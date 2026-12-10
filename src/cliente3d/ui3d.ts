// Interface moderna sobreposta do cliente /jogo/3d/:
// - HUD compacto no topo em formato pílula translúcida (local, objetivo curto, seletor A1/A2/B1, badge Local/Online, botão Caderno com contador e destaque para palavra nova)
// - Caixa de diálogo moderna na base (estética RPG de console/Switch sobre o 3D: crachá com cor do morador, retrato chibi SVG, bolha de fala EN + toggle PT, notas pedagógicas, chips clicáveis, texto livre, suporte pós-resolução da mala, ajuste via visualViewport)
// - Inspeção da mala verde e de placas de Dublin
// - Modal do Caderno moderno, rolável e responsivo (resumo, vocabulário com níveis de evidência, dicas, erros corrigidos, Continuar explorando e Reiniciar cena)
// - Camada de transição suave (fade-3d) e aviso curto discreto (aviso-3d).

import type { Fala } from '../core/conversa/tipos.ts'
import type { Level } from '../core/types.ts'
import type {
  EstadoSessao2D,
  InfoMala2D,
  NotaPedagogica2D,
  NpcId2D,
  PlacaNoMapa,
  ResumoCaderno2D,
  TurnoConversa2D,
} from '../cliente2d/ponte2d.ts'
import { criarElementoRetratoChibi, obterMetaRetratoNpc } from './retratos.ts'

export type PainelAtivo3D = 'nenhum' | 'dialogo' | 'inspecao' | 'caderno'

export interface OpcoesUI3D {
  readonly raiz: HTMLElement
  readonly aoMudarNivel: (nivel: Level) => void
  readonly aoEnviarFala: (npcId: NpcId2D, texto: string, deSugestao: boolean) => Promise<TurnoConversa2D>
  readonly aoAbrirCaderno: () => ResumoCaderno2D
  readonly aoReiniciarCena: () => void
  readonly aoMudarEstadoPainel?: (painel: PainelAtivo3D) => void
  readonly doc?: Document
  readonly win?: Window | null
}

export interface ControladorUI3D {
  readonly atualizarHud: (local: string, objetivo: string, estado: EstadoSessao2D) => void
  readonly abrirConversaNpc: (npcId: NpcId2D, nome: string, papel: string, turno?: TurnoConversa2D | null) => void
  readonly falhaAbertura: () => void
  readonly exibirTurnoNpc: (turno: TurnoConversa2D) => void
  readonly abrirInspecaoMala: (info: InfoMala2D) => void
  readonly abrirInspecaoPlaca: (placa: PlacaNoMapa) => void
  readonly abrirCaderno: (resumo?: ResumoCaderno2D) => void
  readonly fecharPainelAtivo: () => boolean
  readonly painelAtivo: () => PainelAtivo3D
  readonly npcAtual: () => NpcId2D | null
  readonly estaBloqueandoMundo: () => boolean
  readonly definirOpacidadeFade: (valor: number) => void
  readonly mostrarAvisoCurto: (texto: string, duracaoMs?: number) => void
  readonly destruir: () => void
}

const NIVEIS_DISPONIVEIS: readonly Level[] = ['A1', 'A2', 'B1']
const DURACAO_AVISO_PADRAO_MS = 2600

function limparFilhos(el: Element): void {
  while (el.firstChild) el.removeChild(el.firstChild)
}

function criarEl<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  classe?: string,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const el = doc.createElement(tag)
  if (classe) el.className = classe
  if (texto !== undefined) el.textContent = texto
  return el
}

/** Calcula deslocamento vertical do teclado virtual no celular via visualViewport. */
export function calcularDeslocamentoTeclado(win: Window | null | undefined): number {
  const vv = win?.visualViewport
  if (!vv) return 0
  const innerH = win?.innerHeight ?? vv.height
  const diff = Math.round(innerH - vv.height - vv.offsetTop)
  return diff > 40 ? diff : 0
}

/** Cria e gerencia toda a camada moderna de HUD, diálogo, Caderno, fade e avisos em DOM puro. */
export function criarUI3D(opcoes: OpcoesUI3D): ControladorUI3D {
  const {
    raiz,
    aoMudarNivel,
    aoEnviarFala,
    aoAbrirCaderno,
    aoReiniciarCena,
    aoMudarEstadoPainel,
  } = opcoes
  const doc = opcoes.doc ?? raiz.ownerDocument ?? document
  const win = opcoes.win !== undefined ? opcoes.win : (doc.defaultView ?? (typeof window !== 'undefined' ? window : null))

  let painel: PainelAtivo3D = 'nenhum'
  let npcAtivo: NpcId2D | null = null
  let retratoAtualNpc: NpcId2D | null = null
  let mostrarTraducao = true
  let enviando = false
  let ultimoTurno: TurnoConversa2D | null = null
  let palavrasVistasNoCaderno = 0
  let timerAviso: ReturnType<typeof setTimeout> | number | null = null
  const desinscrever: (() => void)[] = []

  const agendarTimeout = (fn: () => void, ms: number): ReturnType<typeof setTimeout> | number => {
    if (win?.setTimeout) return win.setTimeout(fn, ms)
    return setTimeout(fn, ms)
  }

  const cancelarTimeout = (id: ReturnType<typeof setTimeout> | number): void => {
    if (win?.clearTimeout) {
      win.clearTimeout(id as number)
      return
    }
    clearTimeout(id as ReturnType<typeof setTimeout>)
  }

  const mudarPainel = (novo: PainelAtivo3D) => {
    if (novo !== 'dialogo') inputResposta.blur?.()
    painel = novo
    caixaDialogo.hidden = novo !== 'dialogo' && novo !== 'inspecao'
    caixaDialogo.dataset.modo = novo === 'inspecao' ? 'inspecao' : 'dialogo'
    modalCaderno.hidden = novo !== 'caderno'
    if (novo !== 'dialogo') npcAtivo = null
    aoMudarEstadoPainel?.(novo)
  }

  // ============================================================================
  // 0. CAMADA DE TRANSIÇÃO SUAVE (FADE DE INTERIORES) E AVISO CURTO
  // ============================================================================
  const fadeEl = criarEl(doc, 'div', 'fade-3d')
  fadeEl.id = 'fade-3d'
  fadeEl.setAttribute('aria-hidden', 'true')
  fadeEl.dataset.opacidade = '0.000'
  fadeEl.dataset.ativo = 'false'
  fadeEl.style?.setProperty?.('opacity', '0')
  raiz.appendChild(fadeEl)

  const avisoEl = criarEl(doc, 'div', 'aviso-3d')
  avisoEl.id = 'aviso-3d'
  avisoEl.hidden = true
  avisoEl.setAttribute('role', 'status')
  avisoEl.setAttribute('aria-live', 'polite')
  raiz.appendChild(avisoEl)

  // ============================================================================
  // 1. HUD COMPACTO NO TOPO EM FORMATO PÍLULA TRANSLÚCIDA
  // ============================================================================
  const hud = criarEl(doc, 'header', 'hud-3d')
  hud.id = 'hud-3d'
  hud.setAttribute('aria-label', 'Barra de informações da cena')

  const hudInfo = criarEl(doc, 'div', 'hud-3d-info')
  const hudLocalLinha = criarEl(doc, 'div', 'hud-3d-local-linha')
  const hudLocalPonto = criarEl(doc, 'span', 'hud-3d-ponto-local')
  hudLocalPonto.setAttribute('aria-hidden', 'true')
  const hudLocal = criarEl(doc, 'div', 'hud-3d-local', 'Connolly Station')
  hudLocal.id = 'hud-3d-local'
  hudLocalLinha.appendChild(hudLocalPonto)
  hudLocalLinha.appendChild(hudLocal)

  const hudObjetivo = criarEl(doc, 'p', 'hud-3d-objetivo', 'Fale com Ciarán sobre a mala')
  hudObjetivo.id = 'hud-3d-objetivo'
  hudInfo.appendChild(hudLocalLinha)
  hudInfo.appendChild(hudObjetivo)

  const hudAcoes = criarEl(doc, 'div', 'hud-3d-acoes')

  const nivelGrupo = criarEl(doc, 'div', 'hud-3d-niveis')
  nivelGrupo.setAttribute('role', 'group')
  nivelGrupo.setAttribute('aria-label', 'Nível de inglês')
  const botoesNivel = new Map<Level, HTMLButtonElement>()
  for (const nv of NIVEIS_DISPONIVEIS) {
    const btn = criarEl(doc, 'button', 'hud-3d-nivel-btn', nv)
    btn.type = 'button'
    btn.dataset.nivel = nv
    btn.setAttribute('aria-pressed', nv === 'A1' ? 'true' : 'false')
    if (nv === 'A1') btn.classList?.add('ativo')
    const onClick = () => {
      if (!enviando && (painel !== 'dialogo' || ultimoTurno)) aoMudarNivel(nv)
    }
    btn.addEventListener('click', onClick)
    desinscrever.push(() => btn.removeEventListener('click', onClick))
    botoesNivel.set(nv, btn)
    nivelGrupo.appendChild(btn)
  }

  const indicadorModo = criarEl(doc, 'span', 'hud-3d-modo', 'Local')
  indicadorModo.id = 'hud-3d-modo'
  indicadorModo.dataset.modo = 'local'
  indicadorModo.setAttribute('aria-label', 'Modo de conversa')

  const btnCaderno = criarEl(doc, 'button', 'hud-3d-caderno-btn')
  btnCaderno.id = 'btn-caderno-3d'
  btnCaderno.type = 'button'
  btnCaderno.dataset.destaque = 'false'
  btnCaderno.dataset.novas = 'false'
  btnCaderno.setAttribute('aria-label', 'Abrir Caderno de vocabulário (C)')
  const cadernoPontoNovo = criarEl(doc, 'span', 'hud-3d-caderno-novo')
  cadernoPontoNovo.id = 'hud-3d-caderno-novo'
  cadernoPontoNovo.hidden = true
  cadernoPontoNovo.setAttribute('aria-hidden', 'true')
  const cadernoRotulo = criarEl(doc, 'span', 'hud-3d-caderno-texto', 'Caderno')
  const cadernoContador = criarEl(doc, 'span', 'hud-3d-caderno-cont', '0')
  cadernoContador.id = 'hud-3d-caderno-cont'
  btnCaderno.appendChild(cadernoPontoNovo)
  btnCaderno.appendChild(cadernoRotulo)
  btnCaderno.appendChild(cadernoContador)

  const onAbrirCadernoClick = () => abrirCaderno()
  btnCaderno.addEventListener('click', onAbrirCadernoClick)
  desinscrever.push(() => btnCaderno.removeEventListener('click', onAbrirCadernoClick))

  hudAcoes.appendChild(nivelGrupo)
  hudAcoes.appendChild(indicadorModo)
  hudAcoes.appendChild(btnCaderno)

  hud.appendChild(hudInfo)
  hud.appendChild(hudAcoes)
  raiz.appendChild(hud)

  // ============================================================================
  // 2. CAIXA DE DIÁLOGO MODERNA NA BASE DA TELA
  // ============================================================================
  const caixaDialogo = criarEl(doc, 'section', 'dialogo-3d')
  caixaDialogo.id = 'dialogo-3d'
  caixaDialogo.hidden = true
  caixaDialogo.dataset.modo = 'dialogo'
  caixaDialogo.setAttribute('role', 'dialog')
  caixaDialogo.setAttribute('aria-modal', 'false')
  caixaDialogo.setAttribute('aria-label', 'Diálogo com morador')

  const dialogoTopo = criarEl(doc, 'div', 'dialogo-3d-topo')

  const retratoWrap = criarEl(doc, 'div', 'dialogo-3d-retrato-wrap')
  const retratoSlot = criarEl(doc, 'div', 'dialogo-3d-retrato')
  retratoSlot.id = 'dialogo-3d-retrato'
  retratoWrap.appendChild(retratoSlot)

  const cabecaTexto = criarEl(doc, 'div', 'dialogo-3d-identidade')
  const crachaLinha = criarEl(doc, 'div', 'dialogo-3d-cracha-linha')
  const nomeEl = criarEl(doc, 'h2', 'dialogo-3d-nome', '')
  nomeEl.id = 'dialogo-3d-nome'
  const papelEl = criarEl(doc, 'p', 'dialogo-3d-papel', '')
  papelEl.id = 'dialogo-3d-papel'
  crachaLinha.appendChild(nomeEl)
  crachaLinha.appendChild(papelEl)

  const seloLivreEl = criarEl(doc, 'span', 'dialogo-3d-selo-livre', 'Mala resolvida · conversa livre aberta')
  seloLivreEl.id = 'dialogo-3d-selo-livre'
  seloLivreEl.hidden = true

  cabecaTexto.appendChild(crachaLinha)
  cabecaTexto.appendChild(seloLivreEl)

  const topoBotoes = criarEl(doc, 'div', 'dialogo-3d-topo-botoes')

  const btnTraducao = criarEl(doc, 'button', 'dialogo-3d-btn-mini', 'Ocultar PT')
  btnTraducao.id = 'btn-traducao-3d'
  btnTraducao.type = 'button'
  btnTraducao.setAttribute('aria-pressed', 'true')

  const btnFecharDialogo = criarEl(doc, 'button', 'dialogo-3d-btn-fechar', 'Fechar')
  btnFecharDialogo.id = 'btn-fechar-dialogo-3d'
  btnFecharDialogo.type = 'button'
  btnFecharDialogo.setAttribute('aria-label', 'Fechar diálogo (Esc)')

  topoBotoes.appendChild(btnTraducao)
  topoBotoes.appendChild(btnFecharDialogo)

  dialogoTopo.appendChild(retratoWrap)
  dialogoTopo.appendChild(cabecaTexto)
  dialogoTopo.appendChild(topoBotoes)

  const corpoFalas = criarEl(doc, 'div', 'dialogo-3d-falas')
  corpoFalas.id = 'dialogo-3d-falas'
  corpoFalas.setAttribute('aria-live', 'polite')

  const blocoDidatico = criarEl(doc, 'aside', 'dialogo-3d-ensino')
  blocoDidatico.id = 'dialogo-3d-ensino'
  blocoDidatico.hidden = true

  const faixaPosResolucao = criarEl(doc, 'div', 'dialogo-3d-pos-resolucao')
  faixaPosResolucao.id = 'dialogo-3d-pos-resolucao'
  faixaPosResolucao.hidden = true
  const posTexto = criarEl(
    doc,
    'span',
    'dialogo-3d-pos-texto',
    'Mala resolvida! Continue praticando inglês ou veja o que aprendeu:',
  )
  const btnVerCadernoPos = criarEl(doc, 'button', 'dialogo-3d-btn-caderno-pos', 'Abrir Caderno')
  btnVerCadernoPos.id = 'btn-caderno-pos-3d'
  btnVerCadernoPos.type = 'button'
  const onPosCaderno = () => abrirCaderno()
  btnVerCadernoPos.addEventListener('click', onPosCaderno)
  desinscrever.push(() => btnVerCadernoPos.removeEventListener('click', onPosCaderno))
  faixaPosResolucao.appendChild(posTexto)
  faixaPosResolucao.appendChild(btnVerCadernoPos)

  const chipsWrap = criarEl(doc, 'div', 'dialogo-3d-chips')
  chipsWrap.id = 'dialogo-3d-chips'
  chipsWrap.setAttribute('aria-label', 'Sugestões de resposta')

  const formResposta = criarEl(doc, 'form', 'dialogo-3d-form')
  formResposta.id = 'dialogo-3d-form'

  const inputResposta = criarEl(doc, 'input', 'dialogo-3d-input')
  inputResposta.id = 'dialogo-3d-input'
  inputResposta.type = 'text'
  inputResposta.autocomplete = 'off'
  inputResposta.placeholder = 'Escreva em inglês…'
  inputResposta.setAttribute('aria-label', 'Sua fala em inglês')

  const btnEnviar = criarEl(doc, 'button', 'dialogo-3d-enviar', 'Enviar')
  btnEnviar.id = 'btn-enviar-3d'
  btnEnviar.type = 'submit'

  formResposta.appendChild(inputResposta)
  formResposta.appendChild(btnEnviar)

  caixaDialogo.appendChild(dialogoTopo)
  caixaDialogo.appendChild(corpoFalas)
  caixaDialogo.appendChild(blocoDidatico)
  caixaDialogo.appendChild(faixaPosResolucao)
  caixaDialogo.appendChild(chipsWrap)
  caixaDialogo.appendChild(formResposta)
  raiz.appendChild(caixaDialogo)

  // ============================================================================
  // 3. MODAL MODERNO DO CADERNO
  // ============================================================================
  const modalCaderno = criarEl(doc, 'section', 'caderno-3d-overlay')
  modalCaderno.id = 'caderno-3d'
  modalCaderno.hidden = true
  modalCaderno.setAttribute('role', 'dialog')
  modalCaderno.setAttribute('aria-modal', 'true')
  modalCaderno.setAttribute('aria-label', 'Caderno de vocabulário de Dublin')

  const cadernoCard = criarEl(doc, 'div', 'caderno-3d-card')

  const cadernoHeader = criarEl(doc, 'div', 'caderno-3d-header')
  const cadernoTitulo = criarEl(doc, 'h2', 'caderno-3d-titulo', 'Caderno · A mala perdida')
  const btnFecharCaderno = criarEl(doc, 'button', 'caderno-3d-fechar', 'Fechar')
  btnFecharCaderno.id = 'btn-fechar-caderno-3d'
  btnFecharCaderno.type = 'button'
  cadernoHeader.appendChild(cadernoTitulo)
  cadernoHeader.appendChild(btnFecharCaderno)

  const cadernoCorpo = criarEl(doc, 'div', 'caderno-3d-corpo')
  cadernoCorpo.id = 'caderno-3d-corpo'

  const cadernoRodape = criarEl(doc, 'div', 'caderno-3d-rodape')
  const btnContinuar = criarEl(doc, 'button', 'caderno-3d-btn-primario', 'Continuar explorando')
  btnContinuar.id = 'btn-continuar-3d'
  btnContinuar.type = 'button'

  const btnReiniciar = criarEl(doc, 'button', 'caderno-3d-btn-secundario', 'Reiniciar cena')
  btnReiniciar.id = 'btn-reiniciar-3d'
  btnReiniciar.type = 'button'

  cadernoRodape.appendChild(btnContinuar)
  cadernoRodape.appendChild(btnReiniciar)

  cadernoCard.appendChild(cadernoHeader)
  cadernoCard.appendChild(cadernoCorpo)
  cadernoCard.appendChild(cadernoRodape)
  modalCaderno.appendChild(cadernoCard)
  raiz.appendChild(modalCaderno)

  // ============================================================================
  // RENDERIZADORES INTERNOS DO DIÁLOGO E DO CADERNO
  // ============================================================================

  const aplicarIdentidadeNpc = (npcId: NpcId2D) => {
    const meta = obterMetaRetratoNpc(npcId)
    caixaDialogo.dataset.npc = npcId
    caixaDialogo.style?.setProperty?.('--cor-npc', meta.corDestaque)
    caixaDialogo.style?.setProperty?.('--cor-npc-fundo', meta.corFundo)
    if (retratoAtualNpc !== npcId || !retratoSlot.firstChild) {
      limparFilhos(retratoSlot)
      retratoSlot.appendChild(criarElementoRetratoChibi(doc, npcId))
      retratoAtualNpc = npcId
    }
  }

  const renderizarFalas = (falas: readonly Fala[]) => {
    limparFilhos(corpoFalas)
    if (falas.length === 0) {
      corpoFalas.appendChild(criarEl(doc, 'p', 'dialogo-3d-en', '…'))
      return
    }
    for (const f of falas) {
      const linha = criarEl(doc, 'div', 'dialogo-3d-linha')
      linha.appendChild(criarEl(doc, 'p', 'dialogo-3d-en', f.orig))
      if (f.pt) {
        const ptEl = criarEl(doc, 'p', 'dialogo-3d-pt', f.pt)
        ptEl.hidden = !mostrarTraducao
        linha.appendChild(ptEl)
      }
      corpoFalas.appendChild(linha)
    }
  }

  const renderizarNotas = (notas: readonly NotaPedagogica2D[]) => {
    limparFilhos(blocoDidatico)
    if (notas.length === 0) {
      blocoDidatico.hidden = true
      return
    }
    blocoDidatico.hidden = false
    for (const nota of notas) {
      const item = criarEl(doc, 'div', `dialogo-3d-nota dialogo-3d-nota-${nota.tipo}`)
      item.appendChild(criarEl(doc, 'span', 'dialogo-3d-nota-titulo', nota.titulo))
      const linhaPrincipal = criarEl(doc, 'div', 'dialogo-3d-nota-corpo')
      linhaPrincipal.appendChild(criarEl(doc, 'strong', 'dialogo-3d-nota-orig', nota.orig))
      if (nota.pt) {
        const pt = criarEl(doc, 'span', 'dialogo-3d-nota-pt', ` — ${nota.pt}`)
        pt.hidden = !mostrarTraducao
        linhaPrincipal.appendChild(pt)
      }
      item.appendChild(linhaPrincipal)
      if (nota.detalhe) {
        item.appendChild(criarEl(doc, 'p', 'dialogo-3d-nota-detalhe', nota.detalhe))
      }
      blocoDidatico.appendChild(item)
    }
  }

  const enviarTextoAtual = async (texto: string, deSugestao: boolean) => {
    const alvoNpc = npcAtivo
    const limpo = texto.trim()
    if (!alvoNpc || !limpo || enviando || !ultimoTurno) return
    enviando = true
    btnEnviar.disabled = true
    try {
      inputResposta.value = ''
      const turno = await aoEnviarFala(alvoNpc, limpo, deSugestao)
      if (painel === 'dialogo' && npcAtivo === alvoNpc) {
        exibirTurnoNpc(turno)
      }
    } catch {
      if (!inputResposta.value) inputResposta.value = limpo
      corpoFalas.appendChild(criarEl(doc, 'p', 'dialogo-3d-erro', 'Não foi possível enviar. Tente novamente.'))
    } finally {
      enviando = false
      btnEnviar.disabled = false
      inputResposta.disabled = false
    }
  }

  const renderizarChips = (sugestoes: readonly Fala[]) => {
    limparFilhos(chipsWrap)
    chipsWrap.hidden = sugestoes.length === 0
    for (const sug of sugestoes.slice(0, 3)) {
      const chip = criarEl(doc, 'button', 'dialogo-3d-chip')
      chip.type = 'button'
      chip.appendChild(criarEl(doc, 'span', 'dialogo-3d-chip-en', sug.orig))
      if (sug.pt) {
        const ptSpan = criarEl(doc, 'span', 'dialogo-3d-chip-pt', sug.pt)
        ptSpan.hidden = !mostrarTraducao
        chip.appendChild(ptSpan)
      }
      chip.addEventListener('click', () => {
        void enviarTextoAtual(sug.orig, true)
      })
      chipsWrap.appendChild(chip)
    }
  }

  const atualizarVisibilidadeTraducao = () => {
    btnTraducao.textContent = mostrarTraducao ? 'Ocultar PT' : 'Traduzir'
    btnTraducao.setAttribute('aria-pressed', mostrarTraducao ? 'true' : 'false')
    if (painel === 'dialogo' && ultimoTurno) {
      renderizarFalas(ultimoTurno.falas)
      renderizarNotas(ultimoTurno.notas)
      renderizarChips(ultimoTurno.sugestoes)
    }
  }

  const onToggleTraducao = () => {
    mostrarTraducao = !mostrarTraducao
    atualizarVisibilidadeTraducao()
  }
  btnTraducao.addEventListener('click', onToggleTraducao)
  desinscrever.push(() => btnTraducao.removeEventListener('click', onToggleTraducao))

  const onSubmitForm = (ev: Event) => {
    ev.preventDefault?.()
    void enviarTextoAtual(inputResposta.value, false)
  }
  formResposta.addEventListener('submit', onSubmitForm)
  desinscrever.push(() => formResposta.removeEventListener('submit', onSubmitForm))

  const onFecharDialogo = () => fecharPainelAtivo()
  btnFecharDialogo.addEventListener('click', onFecharDialogo)
  desinscrever.push(() => btnFecharDialogo.removeEventListener('click', onFecharDialogo))

  const onFecharCaderno = () => fecharPainelAtivo()
  btnFecharCaderno.addEventListener('click', onFecharCaderno)
  btnContinuar.addEventListener('click', onFecharCaderno)
  desinscrever.push(() => {
    btnFecharCaderno.removeEventListener('click', onFecharCaderno)
    btnContinuar.removeEventListener('click', onFecharCaderno)
  })

  const onCliqueBackdropCaderno = (ev: Event) => {
    if (ev.target === modalCaderno) fecharPainelAtivo()
  }
  modalCaderno.addEventListener('click', onCliqueBackdropCaderno)
  desinscrever.push(() => modalCaderno.removeEventListener('click', onCliqueBackdropCaderno))

  const onReiniciar = () => {
    palavrasVistasNoCaderno = 0
    aoReiniciarCena()
    mudarPainel('nenhum')
  }
  btnReiniciar.addEventListener('click', onReiniciar)
  desinscrever.push(() => btnReiniciar.removeEventListener('click', onReiniciar))

  // ---------- Ajuste limpo de teclado mobile via visualViewport ----------
  const atualizarViewport = () => {
    const offset = calcularDeslocamentoTeclado(win)
    raiz.style?.setProperty?.('--kb-offset-3d', `${offset}px`)
  }
  const vv = win?.visualViewport
  vv?.addEventListener?.('resize', atualizarViewport)
  vv?.addEventListener?.('scroll', atualizarViewport)
  desinscrever.push(() => {
    vv?.removeEventListener?.('resize', atualizarViewport)
    vv?.removeEventListener?.('scroll', atualizarViewport)
  })

  // ============================================================================
  // API PÚBLICA DO CONTROLADOR UI 3D
  // ============================================================================

  const atualizarHud = (local: string, objetivo: string, estado: EstadoSessao2D) => {
    hudLocal.textContent = local
    hudObjetivo.textContent = objetivo

    for (const [nv, btn] of botoesNivel) {
      const ativo = nv === estado.nivel
      btn.setAttribute('aria-pressed', ativo ? 'true' : 'false')
      btn.classList?.toggle('ativo', ativo)
    }

    indicadorModo.textContent = estado.modo === 'online' ? 'Online' : 'Local'
    indicadorModo.dataset.modo = estado.modo

    if (estado.totalPalavrasAprendidas < palavrasVistasNoCaderno) {
      palavrasVistasNoCaderno = estado.totalPalavrasAprendidas
    }
    const temPalavraNova = estado.totalPalavrasAprendidas > palavrasVistasNoCaderno
    const destaque = estado.estadoMala === 'resolvida' || temPalavraNova

    cadernoContador.textContent = String(estado.totalPalavrasAprendidas)
    cadernoPontoNovo.hidden = !temPalavraNova
    btnCaderno.dataset.novas = temPalavraNova ? 'true' : 'false'
    btnCaderno.dataset.destaque = destaque ? 'true' : 'false'
    btnCaderno.classList?.toggle('tem-novas', temPalavraNova)
    btnCaderno.classList?.toggle('pulsando', destaque)
  }

  const abrirConversaNpc = (
    npcId: NpcId2D,
    nome: string,
    papel: string,
    turno?: TurnoConversa2D | null,
  ) => {
    npcAtivo = npcId
    ultimoTurno = turno ?? null
    inputResposta.disabled = !turno
    btnEnviar.disabled = !turno
    inputResposta.value = ''
    retratoWrap.hidden = false
    btnTraducao.hidden = false
    formResposta.hidden = false
    chipsWrap.hidden = false
    aplicarIdentidadeNpc(npcId)

    nomeEl.textContent = nome
    papelEl.textContent = papel
    const resolvida = turno?.estadoMala === 'resolvida'
    seloLivreEl.hidden = !resolvida
    faixaPosResolucao.hidden = !resolvida
    faixaPosResolucao.dataset.recemResolvida = turno?.resolveuMalaAgora ? 'true' : 'false'

    if (turno) {
      exibirTurnoNpc(turno)
    } else {
      limparFilhos(corpoFalas)
      corpoFalas.appendChild(criarEl(doc, 'p', 'dialogo-3d-en', 'Chamando morador…'))
      blocoDidatico.hidden = true
      limparFilhos(chipsWrap)
    }
    mudarPainel('dialogo')
  }

  const exibirTurnoNpc = (turno: TurnoConversa2D) => {
    ultimoTurno = turno
    inputResposta.disabled = false
    btnEnviar.disabled = enviando
    npcAtivo = turno.npcId
    aplicarIdentidadeNpc(turno.npcId)
    nomeEl.textContent = turno.npcNome
    papelEl.textContent = turno.npcPapel
    const resolvida = turno.estadoMala === 'resolvida'
    seloLivreEl.hidden = !resolvida
    faixaPosResolucao.hidden = !resolvida
    faixaPosResolucao.dataset.recemResolvida = turno.resolveuMalaAgora ? 'true' : 'false'
    renderizarFalas(turno.falas)
    renderizarNotas(turno.notas)
    renderizarChips(turno.sugestoes)
  }

  const abrirInspecaoMala = (info: InfoMala2D) => {
    npcAtivo = null
    ultimoTurno = null
    delete caixaDialogo.dataset.npc
    caixaDialogo.style?.setProperty?.('--cor-npc', '#1e7852')
    caixaDialogo.style?.setProperty?.('--cor-npc-fundo', '#e5f6ee')
    retratoWrap.hidden = true
    btnTraducao.hidden = true
    formResposta.hidden = true
    chipsWrap.hidden = true
    seloLivreEl.hidden = true
    faixaPosResolucao.hidden = true

    nomeEl.textContent = info.titulo
    papelEl.textContent = 'Pistas coletadas na plataforma 2'

    limparFilhos(corpoFalas)
    corpoFalas.appendChild(criarEl(doc, 'p', 'dialogo-3d-en', info.resumo))
    const lista = criarEl(doc, 'ul', 'dialogo-3d-lista-pistas')
    for (const p of info.pistas) {
      lista.appendChild(criarEl(doc, 'li', 'dialogo-3d-pista', p))
    }
    corpoFalas.appendChild(lista)

    limparFilhos(blocoDidatico)
    blocoDidatico.hidden = false
    blocoDidatico.appendChild(criarEl(doc, 'span', 'dialogo-3d-nota-titulo', 'Vocabulário anotado no Caderno'))
    const vocLine = info.vocabulos.map(v => `${v.orig} (${v.pt})`).join(' · ')
    blocoDidatico.appendChild(criarEl(doc, 'p', 'dialogo-3d-nota-detalhe', vocLine))

    mudarPainel('inspecao')
  }

  const abrirInspecaoPlaca = (placa: PlacaNoMapa) => {
    npcAtivo = null
    ultimoTurno = null
    delete caixaDialogo.dataset.npc
    caixaDialogo.style?.setProperty?.('--cor-npc', '#2e5d7d')
    caixaDialogo.style?.setProperty?.('--cor-npc-fundo', '#eaf3fa')
    retratoWrap.hidden = true
    btnTraducao.hidden = true
    formResposta.hidden = true
    chipsWrap.hidden = true
    seloLivreEl.hidden = true
    faixaPosResolucao.hidden = true
    blocoDidatico.hidden = true

    nomeEl.textContent = placa.titulo
    papelEl.textContent = 'Placa de Dublin'
    limparFilhos(corpoFalas)
    corpoFalas.appendChild(criarEl(doc, 'p', 'dialogo-3d-en', placa.texto))

    mudarPainel('inspecao')
  }

  const abrirCaderno = (resumoPassado?: ResumoCaderno2D) => {
    if (enviando || (painel === 'dialogo' && !ultimoTurno)) return
    const dados = resumoPassado ?? aoAbrirCaderno()
    palavrasVistasNoCaderno = Math.max(palavrasVistasNoCaderno, dados.totalAprendidas)
    cadernoPontoNovo.hidden = true
    btnCaderno.dataset.novas = 'false'
    btnCaderno.classList?.remove('tem-novas')
    const manterDestaque = dados.estadoMala === 'resolvida'
    btnCaderno.dataset.destaque = manterDestaque ? 'true' : 'false'
    btnCaderno.classList?.toggle('pulsando', manterDestaque)

    limparFilhos(cadernoCorpo)

    // 1) Resumo da cena da mala
    const secResumo = criarEl(doc, 'section', 'caderno-3d-secao')
    secResumo.appendChild(criarEl(doc, 'h3', 'caderno-3d-subtitulo', 'Resumo da cena'))
    secResumo.appendChild(criarEl(doc, 'p', 'caderno-3d-resumo', dados.resumoCena))
    const metaTexto = dados.custoUsdTotal > 0
      ? `Turnos: ${dados.turnosTotais} · Modo: ${dados.modo === 'online' ? 'Online' : 'Local'} · Custo: $${dados.custoUsdTotal.toFixed(4)}`
      : `Turnos: ${dados.turnosTotais} · Modo: ${dados.modo === 'online' ? 'Online' : 'Local'} · Vocabulário registrado: ${dados.totalAprendidas}`
    secResumo.appendChild(criarEl(doc, 'p', 'caderno-3d-meta', metaTexto))
    cadernoCorpo.appendChild(secResumo)

    // 2) Vocabulário aprendido
    const secVocab = criarEl(doc, 'section', 'caderno-3d-secao')
    secVocab.appendChild(criarEl(doc, 'h3', 'caderno-3d-subtitulo', `Vocabulário (${dados.vocabulario.length})`))
    const listaVocab = criarEl(doc, 'ul', 'caderno-3d-lista-vocab')
    listaVocab.id = 'caderno-3d-lista-vocab'
    for (const item of dados.vocabulario) {
      const li = criarEl(doc, 'li', 'caderno-3d-vocab-item')
      const topo = criarEl(doc, 'div', 'caderno-3d-vocab-topo')
      topo.appendChild(criarEl(doc, 'strong', 'caderno-3d-vocab-en', item.termo))
      topo.appendChild(criarEl(doc, 'span', `caderno-3d-badge caderno-3d-badge-${item.nivel}`, item.nivelRotulo))
      li.appendChild(topo)
      li.appendChild(criarEl(doc, 'p', 'caderno-3d-vocab-pt', item.pt))
      li.appendChild(criarEl(doc, 'p', 'caderno-3d-vocab-ctx', item.contexto))
      listaVocab.appendChild(li)
    }
    secVocab.appendChild(listaVocab)
    cadernoCorpo.appendChild(secVocab)

    // 3) Dicas de registro e gramática
    const secDicas = criarEl(doc, 'section', 'caderno-3d-secao')
    secDicas.appendChild(criarEl(doc, 'h3', 'caderno-3d-subtitulo', 'Registro e gramática da aula'))
    const listaDicas = criarEl(doc, 'ul', 'caderno-3d-lista-dicas')
    for (const dica of dados.dicas) {
      const li = criarEl(doc, 'li', 'caderno-3d-dica-item')
      li.appendChild(criarEl(doc, 'strong', 'caderno-3d-dica-frase', dica.frase))
      li.appendChild(criarEl(doc, 'p', 'caderno-3d-dica-nota', dica.nota))
      listaDicas.appendChild(li)
    }
    secDicas.appendChild(listaDicas)
    cadernoCorpo.appendChild(secDicas)

    // 4) Erros corrigidos
    const secErros = criarEl(doc, 'section', 'caderno-3d-secao')
    secErros.appendChild(criarEl(doc, 'h3', 'caderno-3d-subtitulo', 'Erros corrigidos'))
    if (dados.erros.length === 0) {
      secErros.appendChild(
        criarEl(
          doc,
          'p',
          'caderno-3d-vazio',
          'Nenhum erro corrigido ainda. Escreva livremente em inglês para receber correções gentis.',
        ),
      )
    } else {
      const listaErros = criarEl(doc, 'ul', 'caderno-3d-lista-erros')
      for (const err of dados.erros) {
        const li = criarEl(doc, 'li', 'caderno-3d-erro-item')
        if (err.disse) li.appendChild(criarEl(doc, 'p', 'caderno-3d-erro-disse', `Você disse: "${err.disse}"`))
        li.appendChild(
          criarEl(doc, 'p', 'caderno-3d-erro-natural', `Forma natural: ${err.natural}${err.pt ? ` (${err.pt})` : ''}`),
        )
        li.appendChild(criarEl(doc, 'p', 'caderno-3d-erro-porque', err.porque))
        listaErros.appendChild(li)
      }
      secErros.appendChild(listaErros)
    }
    cadernoCorpo.appendChild(secErros)

    mudarPainel('caderno')
  }

  const fecharPainelAtivo = (): boolean => {
    if (painel === 'nenhum' || enviando || (painel === 'dialogo' && !ultimoTurno)) return false
    mudarPainel('nenhum')
    return true
  }

  const definirOpacidadeFade = (valor: number) => {
    const limpo = Number.isFinite(valor) ? Math.max(0, Math.min(1, valor)) : 0
    fadeEl.dataset.opacidade = limpo.toFixed(3)
    fadeEl.dataset.ativo = limpo > 0.001 ? 'true' : 'false'
    fadeEl.style?.setProperty?.('opacity', String(limpo))
  }

  const mostrarAvisoCurto = (texto: string, duracaoMs = DURACAO_AVISO_PADRAO_MS) => {
    if (timerAviso !== null) {
      cancelarTimeout(timerAviso)
      timerAviso = null
    }
    const limpo = texto.trim()
    if (!limpo) {
      avisoEl.textContent = ''
      avisoEl.hidden = true
      avisoEl.classList?.remove('visivel')
      return
    }
    avisoEl.textContent = limpo
    avisoEl.hidden = false
    avisoEl.classList?.add('visivel')
    if (duracaoMs > 0) {
      timerAviso = agendarTimeout(() => {
        timerAviso = null
        avisoEl.hidden = true
        avisoEl.classList?.remove('visivel')
      }, duracaoMs)
    }
  }

  return {
    atualizarHud,
    abrirConversaNpc,
    falhaAbertura: () => mudarPainel('nenhum'),
    exibirTurnoNpc,
    abrirInspecaoMala,
    abrirInspecaoPlaca,
    abrirCaderno,
    fecharPainelAtivo,
    painelAtivo: () => painel,
    npcAtual: () => npcAtivo,
    estaBloqueandoMundo: () => painel !== 'nenhum',
    definirOpacidadeFade,
    mostrarAvisoCurto,
    destruir: () => {
      if (timerAviso !== null) {
        cancelarTimeout(timerAviso)
        timerAviso = null
      }
      for (const fn of desinscrever) fn()
      desinscrever.length = 0
      fadeEl.remove?.()
      avisoEl.remove?.()
      hud.remove?.()
      caixaDialogo.remove?.()
      modalCaderno.remove?.()
    },
  }
}
