// Prática curta da lista-alvo do nível (cartões no estilo app de idiomas), aberta pelo caderno.
// conhecer: "Já sei" leva direto a escrever a palavra (prova) · "É nova" mostra sentido e frase e salva.
// reconhecer: escolher o sentido entre três · lembrar: escrever a palavra a partir do sentido.
// Só HTML; a regra mora em core/lista-alvo.ts.
import { confere, opcoesSentido, termoAlvo, type ItemPratica, type ListaAlvo, type ProgressoLista } from '../core/lista-alvo.ts'
import { esc } from './vocab.ts'

export type FasePratica =
  | { kind: 'cartao'; item: ItemPratica; feito: number; total: number; resposta?: { ok: boolean; escrita?: string; escolha?: number } }
  | { kind: 'fim'; acertos: number; total: number; progresso: ProgressoLista }

const frase = (lang: string, item: ItemPratica, comPt: boolean) => {
  const ex = item.palavra.ex
  if (!ex) return ''
  return `<p class="pratica-frase" lang="${esc(lang)}">${esc(ex[0])}</p>${comPt ? `<p class="pratica-frase-pt">${esc(ex[1])}</p><p class="pratica-credito">Tatoeba #${ex[2]} · ${esc(ex[3])} · CC BY 2.0 FR</p>` : ''}`
}

/** Linha do caderno: quanto da lista do nível já está retido, e o botão de praticar. Função pura. */
export function renderResumoListaHtml(lista: ListaAlvo, p: ProgressoLista): string {
  const emCurso = p.por.vista + p.por.reconhece + p.por.produz
  return `<h3>Palavras do ${esc(lista.nivel)} <small>${p.por.retida}/${p.total} retidas</small></h3>
    <div class="lista-barra" role="img" aria-label="${p.por.retida} retidas, ${emCurso} em prática, ${p.por.nova} novas de ${p.total}">
      <i class="retida" style="width:${(100 * p.por.retida) / p.total}%"></i><i class="curso" style="width:${(100 * emCurso) / p.total}%"></i>
    </div>
    <p class="caderno-pe">${emCurso} em prática · ${p.por.nova} ainda novas</p>
    <button type="button" class="praticar alvo-toque" data-praticar>Praticar 5 palavras</button>`
}

/** Cartão da prática. Função pura; `semente` fixa a ordem das opções. */
export function renderPraticaHtml(lista: ListaAlvo, f: FasePratica, semente = 0): string {
  const topo = (feito: number, total: number) => `<div class="vocab-topo"><strong>Palavras do ${esc(lista.nivel)} <small>${feito + 1}/${total}</small></strong>
    <button type="button" class="vocab-fechar alvo-toque" data-pratica="fechar" aria-label="Fechar prática">✕</button></div>`
  if (f.kind === 'fim') {
    return `<div class="vocab-card pratica" role="dialog" aria-label="Fim da prática">
      <div class="vocab-topo"><strong>Prática feita</strong><button type="button" class="vocab-fechar alvo-toque" data-pratica="fechar" aria-label="Fechar prática">✕</button></div>
      <p class="pratica-placar">${f.acertos} de ${f.total} certas.</p>
      <p>${f.progresso.por.retida} de ${f.progresso.total} palavras do ${esc(lista.nivel)} retidas. As que você escreveu certo voltam daqui a alguns dias.</p>
      <button type="button" class="praticar alvo-toque" data-pratica="mais">Mais 5</button></div>`
  }
  const { item, resposta } = f
  const p = item.palavra
  const termo = `<strong class="vocab-termo" lang="${esc(lista.lang)}">${esc(termoAlvo(p))}</strong>`
  const seguir = `<button type="button" class="praticar alvo-toque" data-pratica="seguir">Continuar</button>`
  let corpo = ''
  if (item.tipo === 'conhecer') {
    corpo = resposta
      ? `${termo}<p class="vocab-pt">${esc(p.pt)}</p>${frase(lista.lang, item, true)}<p class="vocab-nota">Salva para revisar.</p>${seguir}`
      : `<p class="pratica-pergunta">Você sabe o que é?</p>${termo}${frase(lista.lang, item, false)}
        <div class="vocab-acoes"><button type="button" class="alvo-toque" data-pratica="sei">Já sei</button><button type="button" class="alvo-toque" data-pratica="nova">É nova</button></div>`
  } else if (item.tipo === 'reconhecer') {
    const { opcoes, certa } = opcoesSentido(lista, p, semente)
    corpo = `<p class="pratica-pergunta">O que quer dizer?</p>${termo}${frase(lista.lang, item, false)}
      <div class="pratica-opcoes">${opcoes.map((o, i) => {
        const cls = resposta ? (i === certa ? ' certa' : i === resposta.escolha ? ' errada' : '') : ''
        return `<button type="button" class="vocab-opcao alvo-toque${cls}" data-pratica="opcao" data-idx="${i}" data-certa="${i === certa ? 1 : 0}"${resposta ? ' disabled' : ''}>${esc(o)}</button>`
      }).join('')}</div>${resposta ? `<p role="status">${resposta.ok ? 'Isso!' : 'Ainda não.'}</p>${seguir}` : ''}`
  } else {
    corpo = `<p class="pratica-pergunta">Como se diz em ${lista.lang === 'de' ? 'alemão' : 'no idioma'}?</p><p class="vocab-pt">${esc(p.pt)}</p>
      ${resposta
        ? `<p role="status">${resposta.ok ? 'Certo!' : `Era: ${termo}`}</p>${frase(lista.lang, item, true)}${seguir}`
        : `<form class="pratica-escrever" data-pratica="escrever"><input name="r" autocomplete="off" autocapitalize="off" spellcheck="false" lang="${esc(lista.lang)}" aria-label="Escreva a palavra"><button type="submit" class="alvo-toque">Conferir</button></form>
          <button type="button" class="vocab-revelar alvo-toque" data-pratica="nao-sei">Não lembro</button>`}`
  }
  return `<div class="vocab-card pratica" role="dialog" aria-label="Prática de palavras">${topo(f.feito, f.total)}${corpo}</div>`
}

export interface PraticaDeps {
  container: HTMLElement
  /** Registra a resposta na fila única e salva (core/lista-alvo.ts › registrarPratica). */
  registrar(item: ItemPratica, acertou: boolean): void
  fila(): ItemPratica[]
  progresso(): ProgressoLista
}

/** Controlador DOM: uma rodada de até 5 cartões. */
export function createPratica(lista: ListaAlvo, d: PraticaDeps) {
  let fila: ItemPratica[] = []
  let i = 0, acertos = 0, total = 0, rodada = 0
  let fase: FasePratica | null = null
  // fixa por cartão (inclusive no retorno da resposta): muda só de um cartão ou de uma rodada para outra
  const semente = () => i * 7919 + rodada * 31
  function paint() {
    if (!fase) { d.container.hidden = true; d.container.innerHTML = ''; return }
    d.container.hidden = false
    d.container.innerHTML = renderPraticaHtml(lista, fase, semente())
    d.container.querySelector<HTMLInputElement>('input[name="r"]')?.focus()
  }
  function mostrar() {
    fase = i < fila.length ? { kind: 'cartao', item: fila[i], feito: i, total: fila.length } : { kind: 'fim', acertos, total, progresso: d.progresso() }
    paint()
  }
  function responder(ok: boolean, extra: { escrita?: string; escolha?: number } = {}) {
    if (!fase || fase.kind !== 'cartao') return
    d.registrar(fase.item, ok)
    total++
    if (ok) acertos++
    fase = { ...fase, resposta: { ok, ...extra } }
    paint()
  }
  function abrir() { fila = d.fila(); rodada++; i = 0; acertos = 0; total = 0; mostrar() }
  d.container.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-pratica]')
    if (!b || !fase) return
    const a = b.dataset.pratica
    if (a === 'fechar') { fase = null; paint() }
    else if (a === 'mais') abrir()
    else if (a === 'seguir') { i++; mostrar() }
    else if (a === 'nova') responder(false)
    else if (a === 'sei' && fase.kind === 'cartao') {
      // "Já sei" não conta nada sozinho: vira a prova de escrever na hora.
      fila[i] = { palavra: fase.item.palavra, tipo: 'lembrar' }
      mostrar()
    } else if (a === 'opcao') responder(b.dataset.certa === '1', { escolha: Number(b.dataset.idx) })
    else if (a === 'nao-sei') responder(false)
  })
  d.container.addEventListener('submit', e => {
    e.preventDefault()
    if (!fase || fase.kind !== 'cartao') return
    const escrita = String(new FormData(e.target as HTMLFormElement).get('r') ?? '')
    if (!escrita.trim()) return
    responder(confere(lista.lang, fase.item.palavra, escrita), { escrita })
  })
  return { abrir, fechar: () => { fase = null; paint() }, aberta: () => fase !== null }
}
