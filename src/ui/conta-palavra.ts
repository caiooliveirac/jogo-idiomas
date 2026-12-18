// Interface HTML pura e controlador DOM da mecânica "Conta da palavra" (#conta-palavra).
// Zero emojis novos (usa `ic()` de `src/ui/icones.ts`), 100% escapado com `esc()`, suporte RTL via `rtlAttr()`.
import {
  abrirContaPalavra,
  notaMargemConta,
  novaTentativaSemAjuda,
  registrarAjudaConta,
  sairDaContaSemTravar,
  tentarQuitarConta,
  type ContaPalavraDef,
  type ContaPalavraEstado,
  type ContasPalavraMapa,
  type ResultadoTentativaConta,
} from '../core/conta-palavra.ts'
import { nomeIdioma } from '../core/conversa/escrita.ts'
import type { Game } from '../core/game.ts'
import { scoreEvidence } from '../core/pedagogia.ts'
import type { Level } from '../core/types.ts'
import { rtlAttr } from './direcao-texto.ts'
import { ic } from './icones.ts'
import { esc } from './vocab.ts'

export interface RenderContaPalavraOpts {
  def: ContaPalavraDef
  estado?: ContaPalavraEstado
  level: Level
  /** Morador/balcão ativo nesta interação (dono ou transferência). */
  npcId?: string
  /** Ajuda/glosa atualmente visível na tela. */
  mostrarAjuda?: boolean
  /** Último resultado de tentativa submetida nesta abertura. */
  resultado?: ResultadoTentativaConta | null
  /** Valor atual no campo de escrita (para preservar se necessário). */
  valorInput?: string
}

/**
 * Função pura: renderiza o cartão completo da lousa de fiado (`#conta-palavra`),
 * projetado para caber em <= 1 tela em 390×844 e 1280×800 com alvos táteis >= 44 px.
 */
export function renderContaPalavraHtml(opts: RenderContaPalavraOpts): string {
  const {
    def,
    estado,
    level,
    mostrarAjuda = false,
    resultado = null,
    valorInput = '',
  } = opts

  const activeNpcId = opts.npcId && (opts.npcId === def.donoNpcId || def.transferenciaNpcIds.includes(opts.npcId))
    ? opts.npcId
    : def.donoNpcId
  const emTransferencia = activeNpcId !== def.donoNpcId
  const spec = def.niveis[level]
  const quitada = estado?.status === 'quitada'
  const ajudaAtiva = mostrarAjuda || Boolean(estado?.assistsRodada.length)
  const dirAlvo = rtlAttr(def.lang)

  const localTitulo = emTransferencia
    ? (def.transferenciaNomes[activeNpcId] ?? activeNpcId)
    : def.lugarNome
  const falante = emTransferencia
    ? (def.transferenciaNomes[activeNpcId] ?? activeNpcId).split('·')[0].trim()
    : def.donoNome

  const situacaoAlvo = emTransferencia ? spec.situacaoTransferenciaDe : spec.situacaoDe
  const situacaoPt = emTransferencia ? spec.situacaoTransferenciaPt : spec.situacaoPt

  const statusBadge = quitada
    ? `<span class="conta-badge quitada">Quitada</span>`
    : `<span class="conta-badge aberta">Aberta na lousa</span>`

  const notaMargem = notaMargemConta(def, estado, level)

  const ajudaHtml = ajudaAtiva && !quitada
    ? `<div class="conta-ajuda" role="note">
        <strong>${ic('traduzir')} Ajuda / glosa (conta só como exposição — não apaga a lousa):</strong>
        <p class="conta-ajuda-modelo"><span lang="${esc(def.lang)}"${dirAlvo}>${esc(spec.formaCerta)}</span> <small>· ${esc(def.termoPt)}</small></p>
        <p class="conta-ajuda-dica">${esc(spec.dicaPt)}</p>
      </div>`
    : ''

  let feedbackHtml = ''
  if (resultado) {
    const sc = scoreEvidence(resultado.evidence)
    const evLabel = sc.demonstrado > 0
      ? 'Evidência: demonstrado em escrita (1ª tentativa sem ajuda)'
      : resultado.quitou
        ? 'Evidência: exposição em escrita (lousa quitada após tentativa anterior)'
        : 'Evidência: apenas exposição (0 demonstrado)'
    const classe = resultado.quitou ? 'ok' : resultado.desfecho === 'erro-plausivel' ? 'humor' : 'apoio'
    feedbackHtml = `<div class="conta-retorno ${classe}" role="status" aria-live="polite">
      <p class="conta-retorno-fala"><b class="conta-falante">${esc(falante)}:</b> <span lang="${esc(def.lang)}"${dirAlvo}>${esc(resultado.falaDe)}</span></p>
      <p class="conta-retorno-pt">${esc(resultado.falaPt)}</p>
      <p class="conta-retorno-meta">${esc(evLabel)} · Margem do caderno: <em>${esc(notaMargemConta(def, resultado.estado, level))}</em></p>
    </div>`
  }

  const altNpcId = def.transferenciaNpcIds[0]
  const altNpcLabel = altNpcId
    ? (def.transferenciaNomes[altNpcId] ?? altNpcId).split('·')[0].trim()
    : ''

  const transferBtnHtml = !quitada && altNpcId
    ? emTransferencia
      ? `<button type="button" class="conta-btn-sec alvo-toque" data-conta-action="toggle-transfer" data-npc="${esc(def.donoNpcId)}">${ic('trocar')} Voltar a ${esc(def.donoNome)}</button>`
      : `<button type="button" class="conta-btn-sec alvo-toque" data-conta-action="toggle-transfer" data-npc="${esc(altNpcId)}">${ic('trocar')} Tentar em ${esc(altNpcLabel)}</button>`
    : ''

  const formHtml = quitada
    ? `<div class="conta-quitada-box" role="status">
        <p class="conta-quitada-nota"><strong>Margem do Wanderbuch:</strong> ${esc(notaMargem)}</p>
        <div class="conta-acoes-sec">
          <button type="button" class="conta-btn-prim alvo-toque" data-conta-action="close">${ic('fechar')} Voltar para a praça</button>
        </div>
      </div>`
    : `<form class="conta-form" data-conta-form="1" autocomplete="off">
        <label class="conta-label" for="conta-input">Escreva no idioma (${esc(level)} · escrita livre):</label>
        <div class="conta-input-row">
          <input id="conta-input" class="conta-input alvo-toque" type="text" name="resposta" value="${esc(valorInput)}" placeholder="${esc(`Escreva aqui em ${nomeIdioma(def.lang)}`)}"${dirAlvo} autocomplete="off" spellcheck="false" />
          <button type="submit" class="conta-btn-prim alvo-toque" data-conta-action="submit" aria-label="Enviar resposta">${ic('enviar')} Enviar</button>
        </div>
      </form>
      <div class="conta-acoes-sec">
        <button type="button" class="conta-btn-sec alvo-toque" data-conta-action="help">${ic('traduzir')} Ver ajuda / glosa</button>
        ${transferBtnHtml}
        <button type="button" class="conta-btn-sair alvo-toque" data-conta-action="leave">${ic('tchau')} Levar e deixar para depois</button>
      </div>`

  return `<div class="card conta-card" role="dialog" aria-modal="true" aria-labelledby="conta-titulo">
    <button type="button" class="fechar alvo-toque" data-conta-action="close" aria-label="Fechar lousa">${ic('fechar')}</button>
    <header class="conta-cab">
      <p class="conta-kicker">${ic('lapis')} Lousa de fiado · ${esc(localTitulo)}</p>
      <div class="conta-titulo-linha">
        <h2 id="conta-titulo">${esc(falante)}</h2>
        <span class="conta-nivel" aria-label="Nível ${esc(level)}">${esc(level)}</span>
        ${statusBadge}
      </div>
    </header>
    <div class="conta-lousa" aria-label="Anotação na lousa de giz">
      <span class="conta-lousa-risco" lang="${esc(def.lang)}"${dirAlvo}>${esc(spec.lousa)}</span>
      <small class="conta-lousa-entrega">${esc(def.entregaCotidiana)}</small>
    </div>
    <section class="conta-fala">
      <p class="conta-fala-alvo" lang="${esc(def.lang)}"${dirAlvo}>${esc(situacaoAlvo)}</p>
      ${level === 'A1' || ajudaAtiva ? `<p class="conta-fala-pt">${esc(situacaoPt)}</p>` : ''}
    </section>
    ${ajudaHtml}
    ${formHtml}
    ${feedbackHtml}
  </div>`
}

/**
 * Função pura: renderiza a nota discreta na margem do Caderno (`src/ui/painel.ts`),
 * mostrando o estado da lousa da cidade atual e oferecendo 1 botão para abrir.
 */
export function renderContaMargemHtml(
  defs: readonly ContaPalavraDef[],
  contas: Readonly<ContasPalavraMapa>,
  cityId: string,
  level: Level,
): string {
  const daCidade = defs.filter(d => d.cityId === cityId)
  if (!daCidade.length) return ''
  const itens = daCidade.map(def => {
    const est = contas[def.id]
    const status = est?.status === 'quitada' ? 'Quitada' : est?.status === 'aberta' ? 'Aberta' : 'Disponível'
    // Aberta ou ainda disponível no balcão: só o risco de giz do nível, nunca o termo (o Caderno não é cola).
    const nota = notaMargemConta(def, est, level)
    return `<button type="button" class="conta-margem-btn alvo-toque" data-abrir-conta="${esc(def.id)}">
      <span class="conta-margem-topo"><b>${ic('lapis')} Lousa de fiado</b><small class="conta-margem-st ${est?.status === 'quitada' ? 'quitada' : 'aberta'}">${esc(status)}</small></span>
      <small class="conta-margem-nota">${esc(nota)}</small>
    </button>`
  }).join('')
  return `<section class="conta-margem" aria-label="Lousa de fiado">${itens}</section>`
}

export interface ContaPalavraControllerDeps {
  container: HTMLElement
  getGame(): Game | null
  onPersist(): void
  onOpen?(): void
}

export interface ContaPalavraController {
  open(def: ContaPalavraDef, opts?: { npcId?: string }): void
  close(): void
  isOpen(): boolean
}

/** Controlador DOM leve para `#conta-palavra`, seguindo o molde de `encomendas.ts` e `descobertas.ts`. */
export function createContaPalavraController(deps: ContaPalavraControllerDeps): ContaPalavraController {
  let activeDef: ContaPalavraDef | null = null
  let activeNpcId: string | undefined = undefined
  let showHelp = false
  let lastResult: ResultadoTentativaConta | null = null

  function close() {
    activeDef = null
    activeNpcId = undefined
    showHelp = false
    lastResult = null
    deps.container.hidden = true
    deps.container.innerHTML = ''
  }

  function render() {
    const g = deps.getGame()
    if (!g || !activeDef) { close(); return }
    const def = activeDef
    const estado = g.state.contas[def.id]
    deps.container.innerHTML = renderContaPalavraHtml({
      def,
      estado,
      level: g.state.level,
      npcId: activeNpcId,
      mostrarAjuda: showHelp,
      resultado: lastResult,
    })

    const form = deps.container.querySelector<HTMLFormElement>('[data-conta-form]')
    const input = deps.container.querySelector<HTMLInputElement>('#conta-input')
    form?.addEventListener('submit', e => {
      e.preventDefault()
      const gameNow = deps.getGame()
      if (!gameNow || !activeDef) return
      const text = input?.value ?? ''
      lastResult = tentarQuitarConta(gameNow, activeDef, text, { npcId: activeNpcId })
      deps.onPersist()
      render()
    })

    deps.container.querySelectorAll<HTMLButtonElement>('[data-conta-action]').forEach(btn => {
      const act = btn.dataset.contaAction
      if (act === 'submit') return
      btn.onclick = () => {
        const gameNow = deps.getGame()
        if (!gameNow || !activeDef) { close(); return }
        if (act === 'close') {
          close()
          return
        }
        if (act === 'leave') {
          sairDaContaSemTravar(gameNow, activeDef)
          deps.onPersist()
          close()
          return
        }
        if (act === 'help') {
          registrarAjudaConta(gameNow, activeDef, 'glosa')
          showHelp = true
          deps.onPersist()
          render()
          return
        }
        if (act === 'toggle-transfer') {
          const nextNpc = btn.dataset.npc
          if (nextNpc) {
            activeNpcId = nextNpc
            lastResult = null
            render()
          }
        }
      }
    })
  }

  deps.container.addEventListener('pointerdown', e => {
    if (e.target === deps.container) close()
  })

  return {
    open(def, opts) {
      const g = deps.getGame()
      if (!g) return
      deps.onOpen?.()
      activeDef = def
      activeNpcId = opts?.npcId ?? def.donoNpcId
      lastResult = null
      const prev = g.state.contas[def.id]
      if (!prev) {
        abrirContaPalavra(g, def)
        showHelp = false
      } else if (prev.status === 'aberta' && prev.tentativas > 0 && prev.assistsRodada.length > 0) {
        // Nova visita após uma rodada assistida anterior: limpa a assistência para tentar sem colar,
        // mantendo `tentativas` histórico honesto para a regra P-26.
        novaTentativaSemAjuda(g, def)
        showHelp = false
      } else {
        showHelp = prev.assistsRodada.length > 0
      }
      deps.onPersist()
      deps.container.hidden = false
      render()
    },
    close,
    isOpen: () => !deps.container.hidden,
  }
}
