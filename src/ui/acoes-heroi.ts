// Teclas e botões das ações do herói: correr, pular, rolar, gestos, bicicleta e jeito de andar.
// Só liga entrada ao núcleo (src/core/acao.ts); a pose fica na cena. Regras: skill `jogo-movimento`.
import { faseExploravel, walkTo, type Game } from '../core/game.ts'
import { iniciarAcao, moveu, sentar, novaAcao, passoAcao, ritmoAcao, alternarBicicleta, type Acao } from '../core/acao.ts'
import { moveToward } from '../core/map.ts'
import { assentoPerto, assentos, comoSentar, type Assento } from '../core/assentos.ts'
import { passoPedal, rumoAte, type Comando } from '../core/pedal.ts'
import { campainha, somBicicleta } from './som-bicicleta.ts'
import type { View } from '../render/scene.ts'
import { estilosAndar, gestosHeroi } from '../content/elenco.ts'
import type { Gesto } from '../core/comportamento.ts'
import { armazenamentoDaSessao, gravarDadoLocal, valorValido } from './dados-locais.ts'
import { ic, type NomeIcone } from './icones.ts'

const ESTILO = 'jogo-idiomas:estiloAndar' as const

export interface AcoesHeroi {
  /** tecla apertada: devolve true se virou ação (para o main não usar de novo) */
  tecla(key: string, g: Game): boolean
  /** a cada quadro, antes dos sub-passos: ritmo no núcleo e quadro da ação para a cena */
  quadro(g: Game, movendo: boolean): void
  /** dentro de cada sub-passo: avanço da rolagem e física da bicicleta */
  passo(g: Game, dt: number): void
  /** pedalando: o main não move o herói pelas setas (são guidão, pedal e freio) */
  pilotando(): boolean
}

export function acoesHeroi(view: View, keys: Set<string>, livre: () => boolean, bot = false): AcoesHeroi {
  const ac = view.acaoHeroi.estado
  const st = armazenamentoDaSessao(bot, () => localStorage)
  try { const raw = st?.getItem(ESTILO); if (valorValido(ESTILO, raw)) ac.estiloAndar = Number(raw) % estilosAndar.length } catch { /* sem armazenamento */ }
  let correrToque = false
  let alvo: { x: number; z: number } | null = null, ultimoFreio = 0
  const pode = (g: Game) => livre() && !g.state.interior && faseExploravel(g.state.phase)
  const tentar = (g: Game, a: Acao, gesto?: Gesto) =>
    pode(g) && iniciarAcao(ac, a, g.state.t, gesto, view.duracaoGesto(gesto ?? (a === 'pular' ? 'pular' : 'rolar')))
  const trocarEstilo = () => {
    ac.estiloAndar = (ac.estiloAndar + 1) % estilosAndar.length
    if (st) gravarDadoLocal(st, ESTILO, String(ac.estiloAndar))
    rotular()
  }

  // botões de toque (e mouse): coluna à direita, acima do botão de ação
  const caixa = document.createElement('div')
  caixa.id = 'acoesHeroi'
  const botao = (icone: NomeIcone, aria: string, fn: () => void) => {
    const b = document.createElement('button')
    b.className = 'alvo-toque'; b.innerHTML = ic(icone); b.title = aria; b.setAttribute('aria-label', aria)
    b.addEventListener('click', e => { e.stopPropagation(); fn() })
    caixa.append(b); return b
  }
  let jogo: Game | null = null
  let estavaDentro = false
  const bCorrer = botao('correr', 'correr (Shift)', () => { if (!jogo || !pode(jogo)) return; correrToque = !correrToque; bCorrer.setAttribute('aria-pressed', String(correrToque)) })
  botao('pular', 'pular (Espaço)', () => jogo && tentar(jogo, 'pular'))
  botao('rolar', 'rolar (R)', () => jogo && tentar(jogo, 'rolar'))
  // B: monta perto da bicicleta, desce devagar (ela fica estacionada); longe, o herói caminha até ela
  const bicicletaTecla = (g: Game) => {
    const r = alternarBicicleta(ac, g.state.player, view.frente().x || view.frente().z ? Math.atan2(view.frente().x, view.frente().z) : 0)
    if (r === 'longe' && ac.estacionada) walkTo(g, ac.estacionada.pos)
    if (r === 'montou') { g.state.target = null; g.state.route = []; g.state.activeNpcFocus = null; alvo = null; ultimoFreio = 0 }
    if (r === 'desceu') { alvo = null; ultimoFreio = 0 }
    bBike.setAttribute('aria-pressed', String(ac.bicicleta))
    bSino.hidden = !ac.bicicleta
    return r !== 'ocupado'
  }
  const bBike = botao('bicicleta', 'bicicleta (B)', () => { if (jogo && pode(jogo)) bicicletaTecla(jogo) })
  // a campainha também avisa a multidão (quem está perto se vira; criança acena)
  const tocar = () => { campainha(); if (jogo) view.acaoHeroi.campainhaEm = jogo.state.t }
  const bSino = botao('sino', 'campainha (Espaço)', () => { if (jogo && pode(jogo) && ac.bicicleta) tocar() })
  bSino.hidden = true
  // F ou 🪑 perto de um banco: senta e vê a cidade passar; andar levanta
  let lugares: Assento[] | null = null
  const sentarPerto = (g: Game) => {
    lugares ??= assentos(g.map)
    const a = assentoPerto(lugares, g.state.player)
    if (!a) return false
    const c = comoSentar(a, g.state.player)
    if (!sentar(ac, { pos: a.pos, altura: a.altura, rumo: c.rumo, pes: c.pes, levantar: c.levantar })) return false
    g.state.player = { ...a.pos }; g.state.target = null; g.state.route = []
    return true
  }
  const bSentar = botao('sentar', 'sentar (F)', () => { if (jogo && pode(jogo)) sentarPerto(jogo) })
  bSentar.hidden = true
  const menu = document.createElement('div')
  menu.id = 'gestosMenu'; menu.hidden = true
  for (const x of gestosHeroi) {
    const b = document.createElement('button')
    b.textContent = `${x.tecla} · ${x.rotulo}`
    b.addEventListener('click', e => { e.stopPropagation(); if (jogo) tentar(jogo, 'gesto', x.gesto); menu.hidden = true })
    menu.append(b)
  }
  const bEstilo = document.createElement('button')
  bEstilo.addEventListener('click', e => { e.stopPropagation(); if (jogo && pode(jogo)) trocarEstilo() })
  menu.append(bEstilo)
  const rotular = () => { bEstilo.textContent = `T · andar: ${estilosAndar[ac.estiloAndar % estilosAndar.length].nome}` }
  rotular()
  botao('gestos', 'gestos (1–6) e jeito de andar (T)', () => { if (jogo && pode(jogo)) menu.hidden = !menu.hidden })
  document.body.append(caixa, menu)

  // Bicicleta/rolagem/pulo da praça não foram calibrados para os cômodos.
  // Cancela a ação em curso na transição e ao iniciar outro Game; preserva o estilo de andar
  // e a bicicleta estacionada fora (estacionando em returnAt se o jogador entrou pedalando).
  function syncSpace(g: Game) {
    const dentro = Boolean(g.state.interior)
    const novoJogo = jogo !== g
    if (novoJogo || (dentro && !estavaDentro)) {
      const estacionada = novoJogo
        ? null
        : ac.estacionada ?? (ac.bicicleta && g.state.interior
          ? {
              pos: { ...g.state.interior.returnAt },
              rumo: ac.pedal?.rumo ?? g.state.interior.returnHeading,
            }
          : null)
      Object.assign(ac, novaAcao(), { estiloAndar: ac.estiloAndar, gesto: undefined, estacionada })
      view.acaoHeroi.quadro = { altura: 0, avanco: 0, progresso: 0 }
      correrToque = false
      alvo = null
      ultimoFreio = 0
      somBicicleta(null, 0)
      bCorrer.setAttribute('aria-pressed', 'false')
      bBike.setAttribute('aria-pressed', 'false')
      bSino.hidden = true
      menu.hidden = true
    }
    jogo = g
    estavaDentro = dentro
    caixa.hidden = dentro
  }

  return {
    tecla(key, g) {
      syncSpace(g)
      if (!pode(g)) return false
      const k = key.toLowerCase()
      if (k === ' ' && ac.bicicleta) { tocar(); return true }
      if (k === ' ') return tentar(g, 'pular')
      if (k === 'r') return tentar(g, 'rolar')
      if (k === 'b') return bicicletaTecla(g)
      if (k === 't') { trocarEstilo(); return true }
      if (k === 'f') return sentarPerto(g)
      const gesto = gestosHeroi.find(x => x.tecla === k)
      if (gesto) return tentar(g, 'gesto', gesto.gesto)
      return false
    },
    quadro(g, movendo) {
      syncSpace(g)
      if (g.state.interior) {
        g.state.ritmo = 1
        bSino.hidden = true
        somBicicleta(null, 0)
        document.body.dataset.bicicleta = 'false'
        return
      }
      ac.correndo = !ac.bicicleta && (correrToque || keys.has('shift'))
      if (movendo) { const p = moveu(ac); if (p) g.state.player = { ...p } }
      lugares ??= assentos(g.map)
      bSentar.hidden = ac.bicicleta || !!ac.sentado || !assentoPerto(lugares, g.state.player)
      const estilo = estilosAndar[ac.estiloAndar % estilosAndar.length]
      g.state.pilotando = ac.bicicleta
      g.state.ritmo = ac.bicicleta || ac.correndo ? ritmoAcao(ac) : estilo.ritmo
      view.acaoHeroi.quadro = passoAcao(ac, g.state.t)
      bSino.hidden = !ac.bicicleta
      somBicicleta(ac.bicicleta ? ac.pedal : null, ultimoFreio)
      document.body.dataset.bicicleta = String(ac.bicicleta)
    },
    pilotando: () => Boolean(ac.bicicleta && !jogo?.state.interior),
    passo(g, dt) {
      if (g.state.interior) return
      if (ac.bicicleta && ac.pedal) {
        const s = g.state
        // toque no chão: vai pedalando até lá; teclas: W/↑ pedala, S/↓ freia, A/D/←/→ viram
        const k = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0)
        const teclas = k('w', 'arrowup') + k('s', 'arrowdown') + k('a', 'arrowleft') + k('d', 'arrowright') > 0
        let c: Comando | null = null
        if (teclas) { s.target = null; s.route = []; s.activeNpcFocus = null; c = { acelerar: k('w', 'arrowup'), frear: k('s', 'arrowdown'), virar: k('d', 'arrowright') - k('a', 'arrowleft') } }
        else if (s.target) {
          // Conserva a rota e o foco do quadro/guia; o núcleo não desloca o
          // herói em duplicidade quando pilotando. Cada ponto usa a física.
          c = rumoAte(ac.pedal, s.player, s.target)
          if (!c) s.target = s.route.shift() ?? null
        }
        c ??= { acelerar: 0, frear: ac.pedal.v > 0 ? 0.15 : 0, virar: 0 }
        if (!faseExploravel(s.phase)) c = { acelerar: 0, frear: 1, virar: 0 }
        ultimoFreio = c.frear
        passoPedal(ac.pedal, c, dt, (d, dir) => {
          const p = s.player, np = moveToward(g.map, p, { x: p.x + dir.x * 10, z: p.z + dir.z * 10 }, d)
          s.player = np
          return Math.hypot(np.x - p.x, np.z - p.z)
        })
        return
      }
      const av = view.acaoHeroi.quadro.avanco
      if (!av || g.state.phase !== 'explorar') return
      const f = view.frente(), p = g.state.player
      g.state.player = moveToward(g.map, p, { x: p.x + f.x * 10, z: p.z + f.z * 10 }, av * dt)
    },
  }
}
