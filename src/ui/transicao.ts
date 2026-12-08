// Tela de transição de viagem (#595): cartão-postal leve com o destino, progresso real da cena
// e uma dica de estação no idioma de destino. Nunca bloqueia: some assim que o 1º quadro fica pronto.
import type { DicaEstacao } from '../core/dicas-estacao.ts'
import { esc } from './vocab.ts'
import {
  ETAPA_INICIAL, pctProgresso, renderDicaHtml, renderTransicaoHtml, textoEtapa,
  type DestinoTransicao, type EstadoTransicao, type ProgressoTransicao,
} from './transicao-html.ts'
import './transicao.css'

export {
  CARTOES_CHEGADA, ERRO_MOTOR_3D, ETAPA_INICIAL, ETAPAS, renderDicaHtml, renderTransicaoHtml, textoEtapa,
  type DestinoTransicao, type EstadoTransicao, type ProgressoTransicao,
} from './transicao-html.ts'

export interface DepsTransicao {
  container: HTMLElement
  /** próxima dica para o destino (rodízio anti-repetição fica em core/dicas-estacao.ts) */
  dica(lang: string): DicaEstacao | null
  temOutra(lang: string): boolean
  hasAudio(d: DicaEstacao): boolean
  ouvir(d: DicaEstacao): void
  salva(d: DicaEstacao): boolean
  salvar(d: DicaEstacao): void
  tentar(): void
  voltar(): void
  nomeCidade(id: string): string
  destino(id: string): DestinoTransicao
}

export function createTransicao(t: DepsTransicao) {
  const el = t.container
  let st: EstadoTransicao | null = null
  let visivel = false
  let fade: ReturnType<typeof setTimeout> | null = null

  const comExtras = (e: EstadoTransicao): EstadoTransicao =>
    ({ ...e, audio: e.dica ? t.hasAudio(e.dica) : false, salva: e.dica ? t.salva(e.dica) : false })
  const pintar = () => {
    if (!st) return
    const foco = (document.activeElement as HTMLElement | null)?.dataset?.transicao
    el.innerHTML = renderTransicaoHtml(comExtras(st))
    if (foco) el.querySelector<HTMLElement>(`[data-transicao="${foco}"]:not([disabled])`)?.focus()
  }
  /**
   * Hidratação (#663): index.html já pintou o cartão de chegada antes de baixar o motor. Se o 1º destino é
   * o mesmo, cabeçalho e barra ficam como estão (sem piscar nem reiniciar a transição da barra); só a dica
   * entra no fim do cartão. Qualquer outro caso repinta como antes.
   */
  const hidratar = (destinoId: string, origemId: string | null): boolean => {
    const pre = el.dataset.pre === 'chegada'
    if (pre) delete el.dataset.pre
    if (!pre || origemId || el.dataset.cidade !== destinoId || !st) return false
    const postal = el.querySelector<HTMLElement>('.tr-postal:not(.tr-falha)')
    if (!postal || !postal.querySelector('.tr-barra')) return false
    st.rotuloEtapa = postal.querySelector('.tr-etapa > span')?.textContent?.trim() || ETAPA_INICIAL
    if (st.dica) postal.insertAdjacentHTML('beforeend', renderDicaHtml(comExtras(st)))
    return true
  }
  el.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-transicao]')
    if (!b || !st) return
    ev.stopPropagation()
    const acao = b.dataset.transicao
    if (acao === 'outra') { st.dica = t.dica(st.destino.lang); pintar() }
    else if (acao === 'ouvir' && st.dica) t.ouvir(st.dica)
    else if (acao === 'salvar' && st.dica) { t.salvar(st.dica); pintar() }
    else if (acao === 'tentar') t.tentar()
    else if (acao === 'voltar') t.voltar()
  })

  const ui = {
    mostrar(destinoId: string, origemId: string | null) {
      if (fade) { clearTimeout(fade); fade = null }
      const destino = t.destino(destinoId)
      st = { destino, origemNome: origemId ? t.nomeCidade(origemId) : null, progresso: null, dica: t.dica(destino.lang), temOutra: t.temOutra(destino.lang), erro: null }
      el.hidden = false
      el.classList.remove('saindo')
      el.setAttribute('aria-busy', 'true')
      document.body.dataset.transicao = 'carregando'
      visivel = true
      if (!hidratar(destinoId, origemId)) pintar()
    },
    progresso(p: ProgressoTransicao) {
      if (!st || st.erro) return
      st.progresso = p
      // só a barra muda: não repinta a dica (o jogador pode estar lendo ou com o foco num botão)
      const barra = el.querySelector<HTMLElement>('.tr-barra')
      const pct = pctProgresso(p)
      if (!barra) { pintar(); return }
      barra.setAttribute('aria-valuenow', String(pct))
      ;(barra.firstElementChild as HTMLElement).style.width = `${pct}%`
      const et = el.querySelector('.tr-etapa')
      if (et) et.innerHTML = `<span>${esc(textoEtapa(p))}</span> <b>${pct}%</b>`
    },
    erro(msg: string, origemId: string | null) {
      if (!st) ui.mostrar('freiburg', origemId)
      st!.erro = msg
      st!.origemNome = origemId ? t.nomeCidade(origemId) : null
      el.hidden = false
      el.setAttribute('aria-busy', 'false')
      document.body.dataset.transicao = 'erro'
      visivel = true
      pintar()
      el.querySelector<HTMLElement>('[data-transicao="tentar"]')?.focus()
    },
    /** Revela a cena na hora: a opacidade cai em CSS (curta) e a interação já fica livre. */
    esconder() {
      visivel = false
      el.setAttribute('aria-busy', 'false')
      document.body.dataset.transicao = 'pronto'
      el.classList.add('saindo')
      fade = setTimeout(() => { if (!visivel) { el.hidden = true; el.classList.remove('saindo') } fade = null }, 220)
    },
    /** Cobre a cena (bloqueia toque e teclado no jogo). */
    cobrindo: () => visivel,
    estado: () => (st ? { ...st, visivel } : null),
  }
  return ui
}
