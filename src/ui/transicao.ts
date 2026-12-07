// Tela de transição de viagem (#595): cartão-postal leve com o destino, progresso real da cena
// e uma dica de estação no idioma de destino. Nunca bloqueia: some assim que o 1º quadro fica pronto.
import type { DicaEstacao } from '../core/dicas-estacao.ts'
import type { ProgressoCena } from './viagem.ts'
import { langDisplayName, rtlAttr } from './direcao-texto.ts'
import { esc } from './vocab.ts'
import './transicao.css'

export interface DestinoTransicao {
  cityId: string
  cidade: string
  /** nome da estação como na placa local (京都駅, محطة مصر…) */
  estacao?: string
  estacaoPt?: string
  lang: string
}

export interface EstadoTransicao {
  destino: DestinoTransicao
  /** nome da cidade de onde se veio (para o "Voltar") */
  origemNome?: string | null
  progresso?: ProgressoCena | null
  dica?: DicaEstacao | null
  /** há outra dica para rodar? */
  temOutra?: boolean
  /** clipe da dica existe no manifesto */
  audio?: boolean
  salva?: boolean
  erro?: string | null
}

const ETAPAS: Record<ProgressoCena['etapa'], string> = {
  mapa: 'Preparando o mapa',
  texturas: 'Carregando texturas',
  geometria: 'Carregando a cidade',
  personagens: 'Chamando os moradores',
  gpu: 'Arrumando a cena',
  modelos: 'Carregando a cidade',
  'primeiro-quadro': 'Arrumando a cena',
  pronto: 'Chegando',
}

/** Renderização pura (testável sem navegador). */
export function renderTransicaoHtml(e: EstadoTransicao): string {
  const d = e.destino
  const p = e.progresso
  const pct = p ? Math.round(Math.max(0, Math.min(1, p.fracao)) * 100) : 0
  const etapa = p ? `${ETAPAS[p.etapa]}${p.total ? ` · ${p.carregados}/${p.total}` : ''}` : 'Embarcando'
  const dir = rtlAttr(d.lang)
  const estacao = d.estacao
    ? `<p class="tr-estacao"><span lang="${esc(d.lang)}"${dir}>${esc(d.estacao)}</span>${d.estacaoPt ? ` <small>· ${esc(d.estacaoPt)}</small>` : ''}</p>`
    : ''
  const cab = `<header class="tr-cab">` +
    `<p class="tr-kicker">🚆 Próxima parada</p>` +
    `<h2 class="tr-cidade">${esc(d.cidade)}</h2>${estacao}` +
    `<p class="tr-idioma">Idioma: <b>${esc(langDisplayName(d.lang))}</b></p>` +
    `</header>`
  if (e.erro) {
    const voltar = e.origemNome
      ? `<button type="button" class="tr-btn" data-transicao="voltar">Voltar para ${esc(e.origemNome)}</button>` : ''
    return `<div class="tr-postal tr-falha" role="alertdialog" aria-labelledby="tr-erro-titulo">${cab}` +
      `<div class="tr-erro"><p id="tr-erro-titulo"><b>A viagem parou no caminho.</b></p><p>${esc(e.erro)} Seu progresso está salvo.</p>` +
      `<div class="tr-acoes"><button type="button" class="tr-btn tr-principal" data-transicao="tentar">Tentar novamente</button>${voltar}</div></div></div>`
  }
  const barra = `<div class="tr-progresso">` +
    `<div class="tr-barra" role="progressbar" aria-label="Preparando ${esc(d.cidade)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>` +
    `<p class="tr-etapa"><span>${esc(etapa)}</span> <b>${pct}%</b></p></div>`
  return `<div class="tr-postal">${cab}${barra}${e.dica ? renderDicaHtml(e) : ''}</div>`
}

function renderDicaHtml(e: EstadoTransicao): string {
  const dica = e.dica!
  const dir = rtlAttr(dica.lang)
  const acoes = [
    e.audio ? `<button type="button" class="tr-btn tr-discreto" data-transicao="ouvir">🔊 Ouvir</button>` : '',
    dica.vocab
      ? e.salva
        ? `<button type="button" class="tr-btn tr-discreto tr-salva" data-transicao="salvar" disabled aria-pressed="true">✓ Salva: <span lang="${esc(dica.lang)}"${dir}>${esc(dica.vocab.termo)}</span></button>`
        : `<button type="button" class="tr-btn tr-discreto" data-transicao="salvar">☆ Salvar palavra para revisão: <span lang="${esc(dica.lang)}"${dir}>${esc(dica.vocab.termo)}</span></button>`
      : '',
    e.temOutra ? `<button type="button" class="tr-btn tr-discreto" data-transicao="outra">↻ Outra dica</button>` : '',
  ].join('')
  return `<section class="tr-dica" aria-label="Dica para a estação" data-dica="${esc(dica.id)}" data-nivel="${esc(dica.nivel)}">` +
    `<p class="tr-dica-rotulo">Na estação <small>(${esc(dica.nivel)})</small></p>` +
    `<p class="tr-frase" lang="${esc(dica.lang)}"${dir}>${esc(dica.frase)}</p>` +
    (dica.leitura ? `<p class="tr-leitura" lang="${esc(dica.lang)}-Latn">${esc(dica.leitura)}</p>` : '') +
    `<p class="tr-pt">${esc(dica.pt)}</p>` +
    `<p class="tr-nota">${esc(dica.nota)}</p>` +
    (acoes ? `<div class="tr-acoes">${acoes}</div>` : '') +
    `</section>`
}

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

  const pintar = () => {
    if (!st) return
    const foco = (document.activeElement as HTMLElement | null)?.dataset?.transicao
    el.innerHTML = renderTransicaoHtml({ ...st, audio: st.dica ? t.hasAudio(st.dica) : false, salva: st.dica ? t.salva(st.dica) : false })
    if (foco) el.querySelector<HTMLElement>(`[data-transicao="${foco}"]:not([disabled])`)?.focus()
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
      pintar()
    },
    progresso(p: ProgressoCena) {
      if (!st || st.erro) return
      st.progresso = p
      // só a barra muda: não repinta a dica (o jogador pode estar lendo ou com o foco num botão)
      const barra = el.querySelector<HTMLElement>('.tr-barra')
      const pct = Math.round(Math.max(0, Math.min(1, p.fracao)) * 100)
      if (!barra) { pintar(); return }
      barra.setAttribute('aria-valuenow', String(pct))
      ;(barra.firstElementChild as HTMLElement).style.width = `${pct}%`
      const et = el.querySelector('.tr-etapa')
      if (et) et.innerHTML = `<span>${esc(`${ETAPAS[p.etapa]}${p.total ? ` · ${p.carregados}/${p.total}` : ''}`)}</span> <b>${pct}%</b>`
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
