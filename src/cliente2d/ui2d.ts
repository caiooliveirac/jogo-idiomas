// Interface 2D do cliente /jogo/2d/:
// - HUD compacto no topo (local, objetivo curto, seletor A1/A2/B1, indicador Online/Local, botão Caderno com contador e pulso)
// - Caixa de diálogo estilo GBA fixada na base (retrato pixel art 16×16, fala EN + toggle PT, bloco didático, 2–3 chips de sugestão, texto livre, suporte pós-resolução da mala, ajuste via visualViewport)
// - Modal/tela do Caderno (resumo da cena da mala, vocabulário aprendido, dicas de registro/gramática, erros corrigidos, Continuar explorando e Reiniciar cena).

import type { Fala } from '../core/conversa/tipos.ts'
import type { Level } from '../core/types.ts'
import {
  SPRITES_2D,
  type EstadoSessao2D,
  type InfoMala2D,
  type ModuloSprites2D,
  type NotaPedagogica2D,
  type NpcId2D,
  type PlacaNoMapa,
  type ResumoCaderno2D,
  type TurnoConversa2D,
} from './ponte2d.ts'
import { desenharRetratoNpc } from './render2d.ts'

export type PainelAtivo2D = 'nenhum' | 'dialogo' | 'inspecao' | 'caderno'

export interface OpcoesUI2D {
  readonly raiz: HTMLElement
  readonly spritesMod?: ModuloSprites2D
  readonly aoMudarNivel: (nivel: Level) => void
  readonly aoEnviarFala: (npcId: NpcId2D, texto: string, deSugestao: boolean) => Promise<TurnoConversa2D>
  readonly aoAbrirCaderno: () => ResumoCaderno2D
  readonly aoReiniciarCena: () => void
  readonly aoMudarEstadoPainel?: (painel: PainelAtivo2D) => void
  readonly doc?: Document
  readonly win?: Window | null
}

export interface ControladorUI2D {
  readonly atualizarHud: (local: string, objetivo: string, estado: EstadoSessao2D) => void
  readonly abrirConversaNpc: (npcId: NpcId2D, nome: string, papel: string, turno?: TurnoConversa2D | null) => void
  readonly falhaAbertura: () => void
  readonly exibirTurnoNpc: (turno: TurnoConversa2D) => void
  readonly abrirInspecaoMala: (info: InfoMala2D) => void
  readonly abrirInspecaoPlaca: (placa: PlacaNoMapa) => void
  readonly abrirCaderno: (resumo?: ResumoCaderno2D) => void
  readonly fecharPainelAtivo: () => boolean
  readonly painelAtivo: () => PainelAtivo2D
  readonly npcAtual: () => NpcId2D | null
  readonly estaBloqueandoMundo: () => boolean
  readonly destruir: () => void
}

const NIVEIS_DISPONIVEIS: readonly Level[] = ['A1', 'A2', 'B1']

function limparFilhos(el: HTMLElement): void {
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

/** Cria e gerencia toda a camada de HUD, diálogo GBA e Caderno em DOM puro. */
export function criarUI2D(opcoes: OpcoesUI2D): ControladorUI2D {
  const {
    raiz,
    aoMudarNivel,
    aoEnviarFala,
    aoAbrirCaderno,
    aoReiniciarCena,
    aoMudarEstadoPainel,
  } = opcoes
  const spritesMod = opcoes.spritesMod ?? SPRITES_2D
  const doc = opcoes.doc ?? raiz.ownerDocument ?? document
  const win = opcoes.win !== undefined ? opcoes.win : (doc.defaultView ?? (typeof window !== 'undefined' ? window : null))

  let painel: PainelAtivo2D = 'nenhum'
  let npcAtivo: NpcId2D | null = null
  let mostrarTraducao = true
  let enviando = false
  let ultimoTurno: TurnoConversa2D | null = null
  const desinscrever: (() => void)[] = []

  const mudarPainel = (novo: PainelAtivo2D) => {
    if (novo !== 'dialogo') inputResposta.blur?.()
    painel = novo
    caixaDialogo.hidden = novo !== 'dialogo' && novo !== 'inspecao'
    modalCaderno.hidden = novo !== 'caderno'
    if (novo !== 'dialogo') npcAtivo = null
    aoMudarEstadoPainel?.(novo)
  }

  // ============================================================================
  // 1. HUD COMPACTO NO TOPO
  // ============================================================================
  const hud = criarEl(doc, 'header', 'hud-2d')
  hud.id = 'hud-2d'
  hud.setAttribute('aria-label', 'Barra de informações da cena')

  const hudInfo = criarEl(doc, 'div', 'hud-2d-info')
  const hudLocal = criarEl(doc, 'div', 'hud-2d-local', 'Connolly Station')
  hudLocal.id = 'hud-2d-local'
  const hudObjetivo = criarEl(doc, 'p', 'hud-2d-objetivo', 'Fale com Ciarán sobre a mala')
  hudObjetivo.id = 'hud-2d-objetivo'
  hudInfo.appendChild(hudLocal)
  hudInfo.appendChild(hudObjetivo)

  const hudAcoes = criarEl(doc, 'div', 'hud-2d-acoes')

  const nivelGrupo = criarEl(doc, 'div', 'hud-2d-niveis')
  nivelGrupo.setAttribute('role', 'group')
  nivelGrupo.setAttribute('aria-label', 'Nível de inglês')
  const botoesNivel = new Map<Level, HTMLButtonElement>()
  for (const nv of NIVEIS_DISPONIVEIS) {
    const btn = criarEl(doc, 'button', 'hud-2d-nivel-btn', nv)
    btn.type = 'button'
    btn.dataset.nivel = nv
    btn.setAttribute('aria-pressed', nv === 'A1' ? 'true' : 'false')
    const onClick = () => { if (!enviando && (painel !== 'dialogo' || ultimoTurno)) aoMudarNivel(nv) }
    btn.addEventListener('click', onClick)
    desinscrever.push(() => btn.removeEventListener('click', onClick))
    botoesNivel.set(nv, btn)
    nivelGrupo.appendChild(btn)
  }

  const indicadorModo = criarEl(doc, 'span', 'hud-2d-modo', 'Local')
  indicadorModo.id = 'hud-2d-modo'
  indicadorModo.dataset.modo = 'local'
  indicadorModo.setAttribute('aria-label', 'Modo de conversa')

  const btnCaderno = criarEl(doc, 'button', 'hud-2d-caderno-btn')
  btnCaderno.id = 'btn-caderno-2d'
  btnCaderno.type = 'button'
  btnCaderno.setAttribute('aria-label', 'Abrir Caderno de vocabulário (C)')
  const cadernoRotulo = criarEl(doc, 'span', 'hud-2d-caderno-texto', 'Caderno')
  const cadernoContador = criarEl(doc, 'span', 'hud-2d-caderno-cont', '0')
  cadernoContador.id = 'hud-2d-caderno-cont'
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
  // 2. CAIXA DE DIÁLOGO ESTILO GBA NA BASE DA TELA
  // ============================================================================
  const caixaDialogo = criarEl(doc, 'section', 'dialogo-gba')
  caixaDialogo.id = 'dialogo-2d'
  caixaDialogo.hidden = true
  caixaDialogo.setAttribute('role', 'dialog')
  caixaDialogo.setAttribute('aria-modal', 'false')
  caixaDialogo.setAttribute('aria-label', 'Diálogo com morador')

  const gbaTopo = criarEl(doc, 'div', 'dialogo-gba-topo')

  const retratoWrap = criarEl(doc, 'div', 'dialogo-gba-retrato-wrap')
  const retratoCanvas = criarEl(doc, 'canvas', 'dialogo-gba-retrato')
  retratoCanvas.id = 'dialogo-2d-retrato'
  retratoCanvas.width = 64
  retratoCanvas.height = 64
  retratoCanvas.setAttribute('aria-hidden', 'true')
  retratoWrap.appendChild(retratoCanvas)

  const cabecaTexto = criarEl(doc, 'div', 'dialogo-gba-identidade')
  const nomeEl = criarEl(doc, 'h2', 'dialogo-gba-nome', '')
  nomeEl.id = 'dialogo-2d-nome'
  const papelEl = criarEl(doc, 'p', 'dialogo-gba-papel', '')
  papelEl.id = 'dialogo-2d-papel'
  const seloLivreEl = criarEl(doc, 'span', 'dialogo-gba-selo-livre', 'Mala resolvida · conversa livre aberta')
  seloLivreEl.id = 'dialogo-2d-selo-livre'
  seloLivreEl.hidden = true
  cabecaTexto.appendChild(nomeEl)
  cabecaTexto.appendChild(papelEl)
  cabecaTexto.appendChild(seloLivreEl)

  const topoBotoes = criarEl(doc, 'div', 'dialogo-gba-topo-botoes')

  const btnTraducao = criarEl(doc, 'button', 'dialogo-gba-btn-mini', 'Ocultar PT')
  btnTraducao.id = 'btn-traducao-2d'
  btnTraducao.type = 'button'
  btnTraducao.setAttribute('aria-pressed', 'true')

  const btnFecharDialogo = criarEl(doc, 'button', 'dialogo-gba-btn-fechar', 'Fechar')
  btnFecharDialogo.id = 'btn-fechar-dialogo-2d'
  btnFecharDialogo.type = 'button'
  btnFecharDialogo.setAttribute('aria-label', 'Fechar diálogo (Esc)')

  topoBotoes.appendChild(btnTraducao)
  topoBotoes.appendChild(btnFecharDialogo)

  gbaTopo.appendChild(retratoWrap)
  gbaTopo.appendChild(cabecaTexto)
  gbaTopo.appendChild(topoBotoes)

  const corpoFalas = criarEl(doc, 'div', 'dialogo-gba-falas')
  corpoFalas.id = 'dialogo-2d-falas'
  corpoFalas.setAttribute('aria-live', 'polite')

  const blocoDidatico = criarEl(doc, 'aside', 'dialogo-gba-ensino')
  blocoDidatico.id = 'dialogo-2d-ensino'
  blocoDidatico.hidden = true

  const faixaPosResolucao = criarEl(doc, 'div', 'dialogo-gba-pos-resolucao')
  faixaPosResolucao.id = 'dialogo-2d-pos-resolucao'
  faixaPosResolucao.hidden = true
  const posTexto = criarEl(doc, 'span', 'dialogo-gba-pos-texto', 'Mala resolvida! Continue praticando inglês ou veja o que aprendeu:')
  const btnVerCadernoPos = criarEl(doc, 'button', 'dialogo-gba-btn-caderno-pos', 'Abrir Caderno')
  btnVerCadernoPos.type = 'button'
  const onPosCaderno = () => abrirCaderno()
  btnVerCadernoPos.addEventListener('click', onPosCaderno)
  desinscrever.push(() => btnVerCadernoPos.removeEventListener('click', onPosCaderno))
  faixaPosResolucao.appendChild(posTexto)
  faixaPosResolucao.appendChild(btnVerCadernoPos)

  const chipsWrap = criarEl(doc, 'div', 'dialogo-gba-chips')
  chipsWrap.id = 'dialogo-2d-chips'
  chipsWrap.setAttribute('aria-label', 'Sugestões de resposta')

  const formResposta = criarEl(doc, 'form', 'dialogo-gba-form')
  formResposta.id = 'dialogo-2d-form'

  const inputResposta = criarEl(doc, 'input', 'dialogo-gba-input')
  inputResposta.id = 'dialogo-2d-input'
  inputResposta.type = 'text'
  inputResposta.autocomplete = 'off'
  inputResposta.placeholder = 'Escreva em inglês…'
  inputResposta.setAttribute('aria-label', 'Sua fala em inglês')

  const btnEnviar = criarEl(doc, 'button', 'dialogo-gba-enviar', 'Enviar')
  btnEnviar.id = 'btn-enviar-2d'
  btnEnviar.type = 'submit'

  formResposta.appendChild(inputResposta)
  formResposta.appendChild(btnEnviar)

  caixaDialogo.appendChild(gbaTopo)
  caixaDialogo.appendChild(corpoFalas)
  caixaDialogo.appendChild(blocoDidatico)
  caixaDialogo.appendChild(faixaPosResolucao)
  caixaDialogo.appendChild(chipsWrap)
  caixaDialogo.appendChild(formResposta)
  raiz.appendChild(caixaDialogo)

  // ============================================================================
  // 3. MODAL / TELA DO CADERNO
  // ============================================================================
  const modalCaderno = criarEl(doc, 'section', 'caderno-2d-overlay')
  modalCaderno.id = 'caderno-2d'
  modalCaderno.hidden = true
  modalCaderno.setAttribute('role', 'dialog')
  modalCaderno.setAttribute('aria-modal', 'true')
  modalCaderno.setAttribute('aria-label', 'Caderno de vocabulário de Dublin')

  const cadernoCard = criarEl(doc, 'div', 'caderno-2d-card')

  const cadernoHeader = criarEl(doc, 'div', 'caderno-2d-header')
  const cadernoTitulo = criarEl(doc, 'h2', 'caderno-2d-titulo', 'Caderno · A mala perdida')
  const btnFecharCaderno = criarEl(doc, 'button', 'caderno-2d-fechar', 'Fechar')
  btnFecharCaderno.id = 'btn-fechar-caderno-2d'
  btnFecharCaderno.type = 'button'
  cadernoHeader.appendChild(cadernoTitulo)
  cadernoHeader.appendChild(btnFecharCaderno)

  const cadernoCorpo = criarEl(doc, 'div', 'caderno-2d-corpo')
  cadernoCorpo.id = 'caderno-2d-corpo'

  const cadernoRodape = criarEl(doc, 'div', 'caderno-2d-rodape')
  const btnContinuar = criarEl(doc, 'button', 'caderno-2d-btn-primario', 'Continuar explorando')
  btnContinuar.id = 'btn-continuar-2d'
  btnContinuar.type = 'button'

  const btnReiniciar = criarEl(doc, 'button', 'caderno-2d-btn-secundario', 'Reiniciar cena')
  btnReiniciar.id = 'btn-reiniciar-2d'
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

  const renderizarFalas = (falas: readonly Fala[]) => {
    limparFilhos(corpoFalas)
    if (falas.length === 0) {
      corpoFalas.appendChild(criarEl(doc, 'p', 'dialogo-gba-en', '…'))
      return
    }
    for (const f of falas) {
      const linha = criarEl(doc, 'div', 'dialogo-gba-linha')
      linha.appendChild(criarEl(doc, 'p', 'dialogo-gba-en', f.orig))
      if (f.pt) {
        const ptEl = criarEl(doc, 'p', 'dialogo-gba-pt', f.pt)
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
      const item = criarEl(doc, 'div', `dialogo-gba-nota dialogo-gba-nota-${nota.tipo}`)
      item.appendChild(criarEl(doc, 'span', 'dialogo-gba-nota-titulo', nota.titulo))
      const frase = criarEl(doc, 'strong', 'dialogo-gba-nota-orig', nota.orig)
      item.appendChild(frase)
      if (nota.pt) {
        const pt = criarEl(doc, 'span', 'dialogo-gba-nota-pt', ` — ${nota.pt}`)
        pt.hidden = !mostrarTraducao
        item.appendChild(pt)
      }
      if (nota.detalhe) {
        item.appendChild(criarEl(doc, 'p', 'dialogo-gba-nota-detalhe', nota.detalhe))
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
      corpoFalas.appendChild(criarEl(doc, 'p', 'dialogo-gba-en', 'Não foi possível enviar. Tente novamente.'))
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
      const chip = criarEl(doc, 'button', 'dialogo-gba-chip')
      chip.type = 'button'
      chip.appendChild(criarEl(doc, 'span', 'dialogo-gba-chip-en', sug.orig))
      if (sug.pt) {
        const ptSpan = criarEl(doc, 'span', 'dialogo-gba-chip-pt', sug.pt)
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

  const onReiniciar = () => {
    aoReiniciarCena()
    mudarPainel('nenhum')
  }
  btnReiniciar.addEventListener('click', onReiniciar)
  desinscrever.push(() => btnReiniciar.removeEventListener('click', onReiniciar))

  // ---------- Ajuste limpo de teclado mobile via visualViewport ----------
  const atualizarViewport = () => {
    const offset = calcularDeslocamentoTeclado(win)
    raiz.style?.setProperty?.('--kb-offset-2d', `${offset}px`)
  }
  const vv = win?.visualViewport
  vv?.addEventListener?.('resize', atualizarViewport)
  vv?.addEventListener?.('scroll', atualizarViewport)
  desinscrever.push(() => {
    vv?.removeEventListener?.('resize', atualizarViewport)
    vv?.removeEventListener?.('scroll', atualizarViewport)
  })

  // ============================================================================
  // API PÚBLICA DO CONTROLADOR UI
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

    cadernoContador.textContent = String(estado.totalPalavrasAprendidas)
    const destaque = estado.estadoMala === 'resolvida'
    btnCaderno.dataset.destaque = destaque ? 'true' : 'false'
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
    desenharRetratoNpc(retratoCanvas, npcId, spritesMod, 4)

    nomeEl.textContent = nome
    papelEl.textContent = papel
    seloLivreEl.hidden = turno?.estadoMala !== 'resolvida'
    faixaPosResolucao.hidden = turno?.estadoMala !== 'resolvida'

    if (turno) {
      exibirTurnoNpc(turno)
    } else {
      limparFilhos(corpoFalas)
      corpoFalas.appendChild(criarEl(doc, 'p', 'dialogo-gba-en', 'Chamando morador…'))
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
    nomeEl.textContent = turno.npcNome
    papelEl.textContent = turno.npcPapel
    const resolvida = turno.estadoMala === 'resolvida'
    seloLivreEl.hidden = !resolvida
    faixaPosResolucao.hidden = !resolvida
    renderizarFalas(turno.falas)
    renderizarNotas(turno.notas)
    renderizarChips(turno.sugestoes)
  }

  const abrirInspecaoMala = (info: InfoMala2D) => {
    npcAtivo = null
    ultimoTurno = null
    retratoWrap.hidden = true
    btnTraducao.hidden = true
    formResposta.hidden = true
    chipsWrap.hidden = true
    seloLivreEl.hidden = true
    faixaPosResolucao.hidden = true

    nomeEl.textContent = info.titulo
    papelEl.textContent = 'Pistas coletadas na plataforma 2'

    limparFilhos(corpoFalas)
    corpoFalas.appendChild(criarEl(doc, 'p', 'dialogo-gba-en', info.resumo))
    const lista = criarEl(doc, 'ul', 'dialogo-gba-lista-pistas')
    for (const p of info.pistas) {
      lista.appendChild(criarEl(doc, 'li', 'dialogo-gba-pista', p))
    }
    corpoFalas.appendChild(lista)

    limparFilhos(blocoDidatico)
    blocoDidatico.hidden = false
    blocoDidatico.appendChild(criarEl(doc, 'span', 'dialogo-gba-nota-titulo', 'Vocabulário anotado no Caderno'))
    const vocLine = info.vocabulos.map(v => `${v.orig} (${v.pt})`).join(' · ')
    blocoDidatico.appendChild(criarEl(doc, 'p', 'dialogo-gba-nota-detalhe', vocLine))

    mudarPainel('inspecao')
  }

  const abrirInspecaoPlaca = (placa: PlacaNoMapa) => {
    npcAtivo = null
    ultimoTurno = null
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
    corpoFalas.appendChild(criarEl(doc, 'p', 'dialogo-gba-en', placa.texto))

    mudarPainel('inspecao')
  }

  const abrirCaderno = (resumoPassado?: ResumoCaderno2D) => {
    if (enviando || (painel === 'dialogo' && !ultimoTurno)) return
    const dados = resumoPassado ?? aoAbrirCaderno()
    limparFilhos(cadernoCorpo)

    // 1) Resumo da cena da mala
    const secResumo = criarEl(doc, 'section', 'caderno-2d-secao')
    secResumo.appendChild(criarEl(doc, 'h3', 'caderno-2d-subtitulo', 'Resumo da cena'))
    secResumo.appendChild(criarEl(doc, 'p', 'caderno-2d-resumo', dados.resumoCena))
    const metaTexto = dados.custoUsdTotal > 0
      ? `Turnos: ${dados.turnosTotais} · Modo: ${dados.modo === 'online' ? 'Online' : 'Local'} · Custo: $${dados.custoUsdTotal.toFixed(4)}`
      : `Turnos: ${dados.turnosTotais} · Modo: ${dados.modo === 'online' ? 'Online' : 'Local'} · Vocabulário registrado: ${dados.totalAprendidas}`
    secResumo.appendChild(criarEl(doc, 'p', 'caderno-2d-meta', metaTexto))
    cadernoCorpo.appendChild(secResumo)

    // 2) Vocabulário aprendido
    const secVocab = criarEl(doc, 'section', 'caderno-2d-secao')
    secVocab.appendChild(criarEl(doc, 'h3', 'caderno-2d-subtitulo', `Vocabulário (${dados.vocabulario.length})`))
    const listaVocab = criarEl(doc, 'ul', 'caderno-2d-lista-vocab')
    listaVocab.id = 'caderno-2d-lista-vocab'
    for (const item of dados.vocabulario) {
      const li = criarEl(doc, 'li', 'caderno-2d-vocab-item')
      const topo = criarEl(doc, 'div', 'caderno-2d-vocab-topo')
      topo.appendChild(criarEl(doc, 'strong', 'caderno-2d-vocab-en', item.termo))
      topo.appendChild(criarEl(doc, 'span', `caderno-2d-badge caderno-2d-badge-${item.nivel}`, item.nivelRotulo))
      li.appendChild(topo)
      li.appendChild(criarEl(doc, 'p', 'caderno-2d-vocab-pt', item.pt))
      li.appendChild(criarEl(doc, 'p', 'caderno-2d-vocab-ctx', item.contexto))
      listaVocab.appendChild(li)
    }
    secVocab.appendChild(listaVocab)
    cadernoCorpo.appendChild(secVocab)

    // 3) Dicas de registro e gramática
    const secDicas = criarEl(doc, 'section', 'caderno-2d-secao')
    secDicas.appendChild(criarEl(doc, 'h3', 'caderno-2d-subtitulo', 'Registro e gramática da aula'))
    const listaDicas = criarEl(doc, 'ul', 'caderno-2d-lista-dicas')
    for (const dica of dados.dicas) {
      const li = criarEl(doc, 'li', 'caderno-2d-dica-item')
      li.appendChild(criarEl(doc, 'strong', 'caderno-2d-dica-frase', dica.frase))
      li.appendChild(criarEl(doc, 'p', 'caderno-2d-dica-nota', dica.nota))
      listaDicas.appendChild(li)
    }
    secDicas.appendChild(listaDicas)
    cadernoCorpo.appendChild(secDicas)

    // 4) Erros corrigidos
    const secErros = criarEl(doc, 'section', 'caderno-2d-secao')
    secErros.appendChild(criarEl(doc, 'h3', 'caderno-2d-subtitulo', 'Erros corrigidos'))
    if (dados.erros.length === 0) {
      secErros.appendChild(criarEl(doc, 'p', 'caderno-2d-vazio', 'Nenhum erro corrigido ainda. Escreva livremente em inglês para receber correções gentis.'))
    } else {
      const listaErros = criarEl(doc, 'ul', 'caderno-2d-lista-erros')
      for (const err of dados.erros) {
        const li = criarEl(doc, 'li', 'caderno-2d-erro-item')
        if (err.disse) li.appendChild(criarEl(doc, 'p', 'caderno-2d-erro-disse', `Você disse: "${err.disse}"`))
        li.appendChild(criarEl(doc, 'p', 'caderno-2d-erro-natural', `Forma natural: ${err.natural}${err.pt ? ` (${err.pt})` : ''}`))
        li.appendChild(criarEl(doc, 'p', 'caderno-2d-erro-porque', err.porque))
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
    destruir: () => {
      for (const fn of desinscrever) fn()
      desinscrever.length = 0
      hud.remove?.()
      caixaDialogo.remove?.()
      modalCaderno.remove?.()
    },
  }
}
