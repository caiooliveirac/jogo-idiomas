// Painel do herói no espírito de MMORPG, com a cara do caderno de viagem (Wanderbuch):
// quadro do herói com barras (XP, carimbos, palavras), relógio da cidade, fios abertos com distância
// e seta, menu único (caderno + atalhos para mapa, missões, personagem, encomendas, teclas e som),
// mapa grande e carimbo que cai na tela quando um capítulo se fecha. Só lê o núcleo (core/caderno.ts).
import { agoraJogo } from '../core/tempo.ts'
import type { Game } from '../core/game.ts'
import { agendaSemana, barras, carimbos, chamados, relogioPainel, rumoNaTela, type Carimbo, type Chamado, type Onde } from '../core/painel.ts'
import { fmtMoney } from '../core/rpg.ts'
import { DIAS } from '../core/relogio.ts'
import { dueWords } from '../core/vocab.ts'
import type { Vec } from '../core/types.ts'
import { desenharMapaGrande, type MapaExtra } from './minimapa.ts'
import { esc } from './vocab.ts'
import { fichaAbas, ligarFicha, renderCadernoHtml, type AbaFicha, type SheetPedagogyState } from './ficha.ts'
import { atalhos, type Atalho } from '../content/atalhos.ts'
import { activeInterior } from '../core/interiores.ts'
import { armazenamentoDaSessao, gravarDadoLocal, valorValido } from './dados-locais.ts'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T
const VISTO = 'jogo-idiomas:carimbosVistos' as const
export const CHAVE_TAMANHO_LETRA = 'jogo-idiomas:tamanhoLetra' as const

export type TamanhoLetra = 'padrao' | 'grande' | 'maior'
export const TAMANHOS_LETRA: readonly { id: TamanhoLetra; rotulo: string; nome: string; escala: number }[] = Object.freeze([
  { id: 'padrao', rotulo: 'A-', nome: 'Letra padrão', escala: 1 },
  { id: 'grande', rotulo: 'A', nome: 'Letra grande', escala: 1.12 },
  { id: 'maior', rotulo: 'A+', nome: 'Letra maior', escala: 1.25 },
])

export function normalizarTamanhoLetra(v: unknown): TamanhoLetra {
  return v === 'grande' || v === 'maior' ? v : 'padrao'
}

export function lerTamanhoLetra(st: Pick<Storage, 'getItem'> | null): TamanhoLetra {
  try {
    const raw = st?.getItem(CHAVE_TAMANHO_LETRA)
    return valorValido(CHAVE_TAMANHO_LETRA, raw) ? normalizarTamanhoLetra(raw) : 'padrao'
  } catch { return 'padrao' }
}

export function aplicarTamanhoLetra(
  tam: TamanhoLetra,
  root: Pick<HTMLElement, 'setAttribute'> | null = typeof document !== 'undefined' ? document.documentElement : null,
): TamanhoLetra {
  const valido = normalizarTamanhoLetra(tam)
  root?.setAttribute('data-letra', valido)
  return valido
}

export function renderControleLetraHtml(atual: TamanhoLetra = 'padrao'): string {
  const ativo = normalizarTamanhoLetra(atual)
  const botoes = TAMANHOS_LETRA.map(op =>
    `<button type="button" class="letra-btn alvo-toque" data-letra-opcao="${op.id}" aria-pressed="${op.id === ativo}" aria-label="${esc(op.nome)}" title="${esc(op.nome)}">${esc(op.rotulo)}</button>`
  ).join('')
  return `<span class="letra-rotulo">Tamanho da letra</span><div class="letra-opcoes">${botoes}</div>`
}

/** Aplica a preferência salva ao abrir e persiste trocas via `gravarDadoLocal` (sem fechar o menu). */
export function escolherTamanhoLetra(
  tam: unknown,
  st: Pick<Storage, 'getItem' | 'setItem'> | null,
  root: Pick<HTMLElement, 'setAttribute'> | null = typeof document !== 'undefined' ? document.documentElement : null,
): TamanhoLetra {
  const valido = aplicarTamanhoLetra(normalizarTamanhoLetra(tam), root)
  if (st) gravarDadoLocal(st, CHAVE_TAMANHO_LETRA, valido)
  return valido
}

/** Teclas do painel (as do herói vêm de src/content/atalhos.ts, lista única da thread de movimento). */
export const ATALHOS_PAINEL: readonly Atalho[] = [
  { tecla: 'Tab', acao: 'abrir o caderno na última guia', toque: 'tocar no retrato' },
  { tecla: 'K', acao: 'caderno: fios do enredo e semana', toque: 'guia 📖' },
  { tecla: 'U', acao: 'carimbos dos moradores', toque: 'guia' },
  { tecla: 'P', acao: 'seu idioma e prioridades', toque: 'guia' },
  { tecla: 'C', acao: 'herói: atributos, profissão, skills', toque: 'guia' },
  { tecla: 'I', acao: 'bolsa: inventário e coleção', toque: 'guia' },
  { tecla: '← →', acao: 'trocar de guia com o caderno aberto', toque: 'tocar na guia' },
  { tecla: 'J', acao: 'missões', toque: 'rodapé do caderno' },
  { tecla: 'L', acao: 'encomendas', toque: 'rodapé do caderno' },
  { tecla: 'M', acao: 'mapa da cidade', toque: '⤢ no minimapa' },
  { tecla: 'Q', acao: 'ir até a conversa aberta mais perto', toque: 'tocar no chamado' },
  { tecla: 'H', acao: 'esta lista', toque: 'rodapé do caderno' },
  { tecla: 'G', acao: 'abrir o Guia e Diário de ajuda', toque: 'botão Guia' },
]

/** Teclas da conversa (src/ui/hud.ts aplica). */
export const ATALHOS_DIALOGO: readonly Atalho[] = [
  { tecla: '1 – 9', acao: 'escolher a resposta com esse número', toque: 'tocar na resposta' },
  { tecla: 'Enter', acao: 'escrever a resposta com suas palavras', toque: 'campo de texto' },
  { tecla: 'R', acao: 'pedir para repetir', toque: '🔁' },
  { tecla: 'V', acao: 'pedir mais devagar', toque: '🐢' },
  { tecla: 'T', acao: 'ver a tradução das falas', toque: 'ver tradução' },
  { tecla: 'Esc', acao: 'sair da conversa (andar ou tocar no chão também sai)', toque: '✕ ou 👋' },
]

export type Aba = 'caderno' | 'trilha' | 'carimbos' | AbaFicha
export const ABAS: readonly { id: Aba; tecla: string }[] = [
  { id: 'caderno', tecla: 'k' }, { id: 'trilha', tecla: 'l' }, { id: 'carimbos', tecla: 'u' }, { id: 'idioma', tecla: 'p' }, { id: 'heroi', tecla: 'c' }, { id: 'bolsa', tecla: 'i' },
]

const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }
const iniciais = (nome: string) => nome.replace(/^(Frau|Herr|Dr\.|Madame|Monsieur|M\.|Mme)\s+/i, '').split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase()

/** Carimbo de tinta de um morador: anel duplo, iniciais e um giro próprio (sempre o mesmo para o mesmo id). */
export function seloSvg(c: Pick<Carimbo, 'id' | 'nome' | 'cor' | 'conhecido'>, lado = 56): string {
  const giro = (hash(c.id) % 25) - 12
  if (!c.conhecido) {
    return `<svg class="selo vazio" width="${lado}" height="${lado}" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="23" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 5"/><text x="28" y="35" text-anchor="middle" font-size="20" font-family="Fraunces, Georgia, serif" fill="currentColor">?</text></svg>`
  }
  return `<svg class="selo" width="${lado}" height="${lado}" viewBox="0 0 56 56" style="color:${esc(c.cor)};transform:rotate(${giro}deg)" aria-hidden="true">
    <circle cx="28" cy="28" r="24.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
    <circle cx="28" cy="28" r="19.5" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="1.5 3"/>
    <text x="28" y="34.5" text-anchor="middle" font-size="17" font-weight="700" font-family="Fraunces, Georgia, serif" fill="currentColor">${esc(iniciais(c.nome))}</text>
  </svg>`
}

/** Abreviação do dia da semana no idioma da cidade (Mo, Di… / lun, mar…): o painel também ensina. */
export function diaNoIdioma(dia: string, lang: string): string {
  const i = (DIAS as readonly string[]).indexOf(dia)
  // 2024-01-07 foi um domingo
  const txt = new Intl.DateTimeFormat(lang === 'arz' ? 'ar-EG' : lang, { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 7 + Math.max(0, i))))
  return txt.replace(/\.$/, '')
}

/** Guia Caderno: elo, fios do enredo (ui/ficha.ts), semana e palavras a rever. Função pura. */
export function renderAbaCadernoHtml(g: Game, agora: number): string {
  const hoje = relogioPainel(agora).dia
  const agenda = agendaSemana(g)
  const semana = [...DIAS.slice(1), DIAS[0]].map(d => {
    const quem = agenda.find(a => a.dia === d)?.quem ?? []
    return `<li class="${d === hoje ? 'hoje' : ''}" data-dia="${d}"><b lang="${esc(g.city.lang)}">${esc(diaNoIdioma(d, g.city.lang))}</b>${quem.map(q => `<i style="background:${esc(q.cor)}" title="${esc(q.nome)}"></i>`).join('')}</li>`
  }).join('')
  const rever = dueWords(g.state.vocab, { lang: g.city.lang, now: agora, limit: 6 })
  const palavras = rever.map(e => `<button type="button" class="rever alvo-toque" data-pt="${esc(e.pt ?? '')}" lang="${esc(g.city.lang)}">${esc(e.termo)}</button>`).join('')
  // listas da praça entram recolhidas (o resumo 4/11 já diz o essencial): a guia cabe numa tela
  return `${renderCadernoHtml(g).replace(/<details class="fio-lista" open>/g, '<details class="fio-lista">')}
    <h3>Semana</h3>
    <ul class="semana">${semana}</ul>
    ${rever.length ? `<h3>Para dizer de novo <small>toque e confira</small></h3><div class="reveres">${palavras}</div>` : ''}`
}

/** Guia Carimbos: um selo por morador, com os capítulos vividos. Função pura. */
export function renderAbaCarimbosHtml(g: Game): string {
  const cs = carimbos(g)
  const b = barras(g)
  const selos = cs.map(c => {
    const pingos = Array.from({ length: c.total }, (_, i) => `<i class="${i < c.feitos ? 'on' : ''}"></i>`).join('')
    return `<li class="morador${c.aberto && c.conhecido ? ' aberto' : ''}" data-morador="${esc(c.id)}">
      ${seloSvg(c)}
      <b>${c.conhecido ? esc(c.nome) : '?'}</b>
      <span class="pingos" aria-label="${c.feitos} de ${c.total} capítulos">${pingos}</span>
    </li>`
  }).join('')
  return `<h3>Carimbos <small>${b.carimbos.feitos}/${b.carimbos.total}</small></h3>
    <ul class="carimbos">${selos}</ul>
    <p class="caderno-pe">${fmtMoney(g.state.hero.money)} · ${b.palavras.ditas}/${b.palavras.total} palavras ditas</p>`
}

/** Caderno inteiro numa página só (resumo para testes e leitura rápida). */
export function renderWanderbuchHtml(g: Game, agora: number): string {
  return `<h2>Caderno de viagem <small>${esc(g.city.name.split('·')[0].trim())}</small></h2>${renderAbaCarimbosHtml(g)}${renderAbaCadernoHtml(g, agora)}`
}

const SETA = '<svg class="chamado-seta" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1.5 12 12 7 9.4 2 12Z" fill="currentColor"/></svg>'
const metros = (d: number) => `${d < 10 ? Math.round(d) : Math.round(d / 5) * 5} m`

/** Fios abertos (até 3): cor do morador, nome (ou "?"), distância e seta. Função pura. */
export function renderChamadosHtml(fios: readonly Chamado[]): string {
  return fios.map(f => `<button type="button" class="chamado alvo-toque${f.novo ? ' novo' : ''}" data-chamado="${esc(f.id)}" aria-label="${esc(`Ir até ${f.novo ? 'alguém novo' : f.nome}`)}"><i style="background:${esc(f.cor)}"></i><b>${f.novo ? '?' : esc(f.nome)}</b><span class="chamado-dist">${metros(f.dist)}</span>${SETA}</button>`).join('')
}

export function renderAtalhosHtml(): string {
  const caps = (t: string) => t.split(/\s*\/\s*|\s+/).filter(Boolean).map(x => x === '–' ? '–' : `<kbd>${esc(x)}</kbd>`).join('')
  const linha = (i: Atalho) => `<li><span class="caps">${caps(i.tecla)}</span><b>${esc(i.acao)}</b><small>${esc(i.toque ?? '')}</small></li>`
  const gestos = atalhos.filter(a => /^[1-9]$/.test(a.tecla))
  const pe = atalhos.filter(a => a.quando === 'a pé' && !gestos.includes(a))
  if (gestos.length) pe.push({ tecla: `${gestos[0].tecla} – ${gestos[gestos.length - 1].tecla}`, acao: 'gestos', toque: gestos[0].toque })
  const grupos: [string, string, readonly Atalho[]][] = [
    ['pe', 'A pé', [...pe, ...atalhos.filter(a => !a.quando)]],
    ['bici', 'Bicicleta', atalhos.filter(a => a.quando === 'de bicicleta')],
    ['dialogo', 'Conversa', ATALHOS_DIALOGO],
    ['menus', 'Menus', ATALHOS_PAINEL],
  ]
  return `<div class="card atalhos"><button type="button" class="fechar alvo-toque" aria-label="Fechar atalhos">✕</button><h2>Atalhos</h2>
    <nav class="guias-mini" role="tablist">${grupos.map(([id, t], i) => `<button type="button" role="tab" class="guia-mini alvo-toque${i ? '' : ' on'}" data-grupo="${id}" aria-selected="${!i}">${esc(t)}</button>`).join('')}</nav>
    ${grupos.map(([id, , itens], i) => `<ul class="teclas"${i ? ' hidden' : ''} data-grupo="${id}">${itens.map(linha).join('')}</ul>`).join('')}</div>`
}

export interface PainelOpts {
  getGame(): Game | null
  /** direção para onde a câmera olha (mesma do minimapa) */
  frente(): Vec
  extraMapa(): Pick<MapaExtra, 'rumo' | 'bicicleta' | 'onde' | 'pontosDescoberta' | 'destinosDescoberta' | 'destaque'>
  /** manda o herói até um ponto da rua (sai do interior se for preciso) */
  andarAte(p: Vec): void
  pontosEncomenda: readonly Vec[]
  /** outra tela do jogo (ficha, missão, encomenda, vocabulário, fim) está aberta */
  outroAberto(): boolean
  bot: boolean
  /** guias Idioma, Herói e Bolsa (ficha) */
  ficha: {
    ped(): SheetPedagogyState; onChange(): void; abrirMissao(id: string): void
    /** mundo não linear (#21): resumo do Diário e "Ir até" morador na guia Herói */
    abrirDiario?(): void
    irAteMorador?(npcId: string): void
  }
  /** 🧭 Trilha de lições do currículo da cidade (HTML pronto: ui/trilha.ts). */
  trilha(g: Game): string
  /** Resumo da lista-alvo do nível no caderno (HTML pronto: ui/pratica.ts); vazio sem lista. */
  listaAlvo?(g: Game): string
  /** Abre a prática curta da lista-alvo. */
  praticar?(g: Game): void
  /** Nota discreta da lousa de fiado na margem do caderno (HTML pronto: ui/conta-palavra.ts). */
  contaMargem?(g: Game): string
  /** Abre uma lousa de fiado a partir da margem do caderno. */
  abrirConta?(g: Game, contaId: string): void
}

export interface Painel {
  update(g: Game, quadro: number): void
  /** tecla do painel: devolve true se foi usada */
  tecla(e: KeyboardEvent): boolean
  /** fecha o que for do painel; devolve true se havia algo aberto */
  fechar(): boolean
  aberto(): boolean
  abrirMenu(aba?: Aba): void
  /** mapa grande da cidade (o Guia abre para mostrar um destaque) */
  abrirMapa(): void
  /** lista de atalhos (o Guia abre quando a pergunta é sobre teclas) */
  abrirAtalhos(): void
  /** Redesenha a aba aberta (ex.: a lista-alvo terminou de baixar). */
  redesenhar(): void
}

export function createPainel(o: PainelOpts): Painel {
  const menu = $('#menu'), mapa = $('#mapaGrande'), atalhos = $('#atalhos')
  const quadro = $<HTMLButtonElement>('#quadro'), relogio = $<HTMLButtonElement>('#relogio'), fiosEl = $('#chamados')
  const pip = quadro.querySelector<HTMLElement>('.pip')!
  const tela = mapa.querySelector('canvas') as HTMLCanvasElement
  let fios: Chamado[] = [], chaveFios = ''
  let temFeira = false
  let jogo: Game | null = null, feitosAntes = new Map<string, number>()
  let toqueParaMundo: ((x: number, y: number) => Vec) | null = null

  const st = armazenamentoDaSessao(o.bot, () => localStorage)
  let tamanhoLetra: TamanhoLetra = aplicarTamanhoLetra(lerTamanhoLetra(st))
  const letraControle = menu.querySelector<HTMLElement>('#letraControle')
  const sincronizarLetraControle = () => {
    if (!letraControle) return
    letraControle.querySelectorAll<HTMLButtonElement>('[data-letra-opcao]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.letraOpcao === tamanhoLetra))
    })
  }
  if (letraControle) {
    if (!letraControle.querySelector('[data-letra-opcao]')) letraControle.innerHTML = renderControleLetraHtml(tamanhoLetra)
    sincronizarLetraControle()
    letraControle.addEventListener('click', e => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-letra-opcao]')
      if (!btn) return
      tamanhoLetra = escolherTamanhoLetra(btn.dataset.letraOpcao, st)
      sincronizarLetraControle()
    })
  }
  const lerVistos = (): Record<string, number> => {
    try { const raw = st?.getItem(VISTO); if (valorValido(VISTO, raw)) return JSON.parse(raw) } catch { /* sem armazenamento */ }
    return {}
  }
  const vistos = (cidade: string) => lerVistos()[cidade] ?? 0
  const marcarVistos = (cidade: string, n: number) => {
    if (st) gravarDadoLocal(st, VISTO, JSON.stringify({ ...lerVistos(), [cidade]: n }))
  }
  const agora = (g: Game) => agoraJogo(g.state) // relógio do mundo (12× o real, só jogando)
  const aberto = () => !menu.hidden || !mapa.hidden || !atalhos.hidden

  function fechar() {
    const havia = aberto()
    menu.hidden = mapa.hidden = atalhos.hidden = true
    return havia
  }
  let abaAtual: Aba = 'caderno'
  const pagina = $('#cadernoPagina')
  const guias = [...menu.querySelectorAll<HTMLButtonElement>('#menuGuias .guia')]
  function desenharAba(g: Game) {
    guias.forEach(b => { const on = b.dataset.aba === abaAtual; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)) })
    menu.dataset.aba = abaAtual
    if (abaAtual === 'caderno') {
      pagina.innerHTML = renderAbaCadernoHtml(g, agora(g)) + (o.listaAlvo?.(g) ?? '') + (o.contaMargem?.(g) ?? '')
      pagina.querySelector<HTMLButtonElement>('[data-praticar]')?.addEventListener('click', () => { fechar(); o.praticar?.(g) })
      pagina.querySelectorAll<HTMLButtonElement>('[data-abrir-conta]').forEach(btn => {
        btn.addEventListener('click', () => {
          const cid = btn.dataset.abrirConta
          if (!cid) return
          fechar()
          o.abrirConta?.(g, cid)
        })
      })
    }
    else if (abaAtual === 'trilha') pagina.innerHTML = o.trilha(g)
    else if (abaAtual === 'carimbos') pagina.innerHTML = renderAbaCarimbosHtml(g)
    else {
      const ped = o.ficha.ped()
      pagina.innerHTML = fichaAbas(g, ped)[abaAtual]
      ligarFicha(pagina, g, o.ficha.onChange, () => desenharAba(g), ped, id => { fechar(); o.ficha.abrirMissao(id) })
      pagina.querySelector<HTMLButtonElement>('[data-open-diary]')?.addEventListener('click', () => { fechar(); o.ficha.abrirDiario?.() })
      pagina.querySelectorAll<HTMLButtonElement>('[data-sheet-goto-npc]').forEach(b => b.onclick = () => { fechar(); o.ficha.irAteMorador?.(b.dataset.sheetGotoNpc!) })
    }
    pagina.scrollTop = 0
    pagina.querySelectorAll<HTMLButtonElement>('.rever').forEach(b => b.onclick = () => {
      const pt = b.dataset.pt
      if (!pt) return
      const de = b.dataset.de ?? b.textContent ?? ''
      b.dataset.de = de
      const virou = b.classList.toggle('virada')
      b.textContent = virou ? pt : de
    })
    if (abaAtual === 'carimbos') { marcarVistos(g.city.id, barras(g).carimbos.feitos); pip.hidden = true }
  }
  function abrirMenu(aba?: Aba) {
    const g = o.getGame()
    if (!g) return
    fechar()
    // carimbo novo esperando: o caderno abre nele
    abaAtual = aba ?? (pip.hidden ? abaAtual : 'carimbos')
    desenharAba(g)
    menu.hidden = false
  }
  for (const b of guias) b.addEventListener('click', e => {
    e.stopPropagation()
    const g = o.getGame()
    if (!g) return
    abaAtual = b.dataset.aba as Aba
    if (menu.hidden) abrirMenu(abaAtual); else desenharAba(g)
  })
  function abrirMapa() {
    const g = o.getGame()
    if (!g || activeInterior(g)) return
    fechar()
    mapa.hidden = false
    toqueParaMundo = desenharMapaGrande(tela, g, o.frente(), { ...o.extraMapa(), pontosEncomenda: o.pontosEncomenda })
  }
  function abrirAtalhos() {
    fechar()
    atalhos.innerHTML = renderAtalhosHtml()
    atalhos.querySelector<HTMLButtonElement>('.fechar')!.onclick = () => { atalhos.hidden = true }
    atalhos.querySelectorAll<HTMLButtonElement>('.guia-mini').forEach(b => b.onclick = () => {
      atalhos.querySelectorAll<HTMLElement>('.guia-mini').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', String(x === b)) })
      atalhos.querySelectorAll<HTMLElement>('ul.teclas').forEach(u => { u.hidden = u.dataset.grupo !== b.dataset.grupo })
    })
    atalhos.hidden = false
  }
  const alternar = (el: HTMLElement, abrir: () => void) => { if (el.hidden) abrir(); else fechar() }

  quadro.onclick = () => { if (!o.outroAberto()) alternar(menu, () => abrirMenu()) }
  relogio.onclick = () => { if (!o.outroAberto()) alternar(menu, () => abrirMenu('caderno')) }
  menu.querySelector<HTMLButtonElement>('.fechar')!.onclick = () => { menu.hidden = true }
  mapa.querySelector<HTMLButtonElement>('.fechar')!.onclick = () => { mapa.hidden = true }
  for (const el of [menu, mapa, atalhos]) el.addEventListener('pointerdown', e => { if (e.target === el) el.hidden = true })
  // os atalhos do menu abrem as telas que já existem: o menu sai da frente antes
  $('#menuAtalhos').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button')
    if (!b || b.id === 'som' || b.classList.contains('fechar')) return
    menu.hidden = true
    if (b.id === 'mapaBtn') abrirMapa()
    else if (b.id === 'atalhosBtn') abrirAtalhos()
  }, true)
  $<HTMLButtonElement>('#mapaMini').onclick = e => { e.stopPropagation(); if (!o.outroAberto()) alternar(mapa, abrirMapa) }
  tela.addEventListener('pointerdown', e => {
    const g = o.getGame()
    if (!g || !toqueParaMundo || g.state.phase !== 'explorar') return
    o.andarAte(toqueParaMundo(e.clientX, e.clientY))
    mapa.hidden = true
  })
  fiosEl.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-chamado]')
    const g = o.getGame()
    const f = fios.find(x => x.id === b?.dataset.chamado)
    if (g && f && g.state.phase === 'explorar' && !o.outroAberto() && !aberto()) o.andarAte(f.at)
  })

  // dica de tecla nos botões de ação (só aparece com mouse): o rótulo já diz a tecla entre parênteses
  for (const b of document.querySelectorAll<HTMLElement>('#acoesHeroi button')) {
    const m = /\(([^)]+)\)/.exec(b.getAttribute('aria-label') ?? '')
    if (m) b.dataset.tecla = m[1].replace('Espaço', '␣').replace('Shift', '⇧')
  }

  function carimboNovo(c: Carimbo) {
    pip.hidden = false
    if (o.bot) return
    const el = $('#carimboVoa')
    el.innerHTML = seloSvg({ ...c, conhecido: true }, 120)
    el.hidden = false
    el.classList.remove('bate')
    void el.offsetWidth
    el.classList.add('bate')
    setTimeout(() => { el.hidden = true }, 2300)
  }

  return {
    aberto, fechar, abrirMenu, abrirMapa, abrirAtalhos,
    redesenhar() { const g = o.getGame(); if (g && !menu.hidden) desenharAba(g) },
    tecla(e) {
      const k = e.key.toLowerCase()
      const g = o.getGame()
      if (!g || o.outroAberto() || e.ctrlKey || e.metaKey || e.altKey) return false
      if (k === 'tab') { e.preventDefault(); alternar(menu, () => abrirMenu()); return true }
      const guia = ABAS.find(x => x.tecla === k)
      if (guia) {
        if (!menu.hidden && abaAtual === guia.id) fechar()
        else abrirMenu(guia.id)
        return true
      }
      if (!menu.hidden && (k === 'arrowleft' || k === 'arrowright')) {
        e.preventDefault()
        const i = ABAS.findIndex(x => x.id === abaAtual)
        abaAtual = ABAS[(i + (k === 'arrowright' ? 1 : ABAS.length - 1)) % ABAS.length].id
        desenharAba(g)
        return true
      }
      if (k === 'm') { alternar(mapa, abrirMapa); return true }
      if (k === 'h') { alternar(atalhos, abrirAtalhos); return true }
      if (k === 'q' && !aberto()) {
        const perto = chamados(g, 1, o.extraMapa().onde)[0]
        if (perto && g.state.phase === 'explorar' && !activeInterior(g)) o.andarAte(perto.at)
        return true
      }
      const outro = ({ j: '#missaoBtn', l: '#encomendasBtn', g: '#guiaBtn' } as Record<string, string>)[k]
      if (outro) { fechar(); $<HTMLButtonElement>(outro).click(); return true }
      return aberto()
    },
    update(g, n) {
      if (g !== jogo) {
        jogo = g
        feitosAntes = new Map(carimbos(g).map(c => [c.id, c.feitos]))
        pip.hidden = barras(g).carimbos.feitos <= vistos(g.city.id)
        quadro.hidden = relogio.hidden = false
        chaveFios = '?'
        // o toldo só aparece em cidade cujo conteúdo usa a feira como condição
        temFeira = /"!?feira"/.test(JSON.stringify(g.city.dialog[g.state.level]))
      }
      if (n % 6 === 0) {
        const f = o.frente()
        const dentro = Boolean(activeInterior(g))
        document.body.dataset.interior = String(dentro)
        fios = g.state.phase === 'explorar' && !dentro ? chamados(g, 3, o.extraMapa().onde) : []
        const chave = fios.map(x => x.id + (x.novo ? '?' : '')).join('|')
        if (chave !== chaveFios) { chaveFios = chave; fiosEl.innerHTML = renderChamadosHtml(fios) }
        fios.forEach((x, i) => {
          const b = fiosEl.children[i] as HTMLElement | undefined
          if (!b) return
          b.querySelector('.chamado-dist')!.textContent = metros(x.dist)
          ;(b.querySelector('.chamado-seta') as SVGElement).style.transform = `rotate(${rumoNaTela(g.state.player, x.at, f).toFixed(2)}rad)`
        })
      }
      if (n % 30 === 0) {
        const b = barras(g)
        quadro.style.setProperty('--xp', `${Math.round(b.xp * 100)}%`)
        quadro.style.setProperty('--carimbos', `${b.carimbos.total ? Math.round(b.carimbos.feitos / b.carimbos.total * 100) : 0}%`)
        quadro.style.setProperty('--ouvidas', `${b.palavras.total ? Math.round(b.palavras.ouvidas / b.palavras.total * 100) : 0}%`)
        quadro.style.setProperty('--ditas', `${b.palavras.total ? Math.round(b.palavras.ditas / b.palavras.total * 100) : 0}%`)
        $('#dinheiro').textContent = fmtMoney(g.state.hero.money)
        const r = relogioPainel(agora(g))
        relogio.dataset.noite = String(r.noite)
        relogio.dataset.feira = String(r.feira && temFeira)
        $('#relogioDia').textContent = diaNoIdioma(r.dia, g.city.lang)
        $('#relogioHora').textContent = r.hora
        for (const c of carimbos(g)) {
          const antes = feitosAntes.get(c.id) ?? 0
          if (c.feitos > antes) carimboNovo(c)
          feitosAntes.set(c.id, c.feitos)
        }
      }
    },
  }
}
