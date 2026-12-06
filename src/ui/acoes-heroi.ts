// Teclas e botões das ações do herói: correr, pular, rolar, gestos, bicicleta e jeito de andar.
// Só liga entrada ao núcleo (src/core/acao.ts); a pose fica na cena. Regras: skill `jogo-movimento`.
import { walkTo, type Game } from '../core/game.ts'
import { iniciarAcao, moveu, passoAcao, ritmoAcao, alternarBicicleta, type Acao } from '../core/acao.ts'
import { moveToward } from '../core/map.ts'
import { passoPedal, rumoAte, type Comando } from '../core/pedal.ts'
import { campainha, somBicicleta } from './som-bicicleta.ts'
import type { View } from '../render/scene.ts'
import { estilosAndar, gestosHeroi } from '../content/elenco.ts'
import type { Gesto } from '../core/comportamento.ts'

const ESTILO = 'jogo-idiomas:estiloAndar'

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

export function acoesHeroi(view: View, keys: Set<string>, livre: () => boolean): AcoesHeroi {
  const ac = view.acaoHeroi.estado
  try { ac.estiloAndar = Number(localStorage.getItem(ESTILO)) || 0 } catch { /* sem armazenamento */ }
  let correrToque = false
  let ultimoFreio = 0
  const pode = (g: Game) => livre() && (g.state.phase === 'explorar' || g.state.phase === 'regata')
  const tentar = (g: Game, a: Acao, gesto?: Gesto) =>
    pode(g) && iniciarAcao(ac, a, g.state.t, gesto, view.duracaoGesto(gesto ?? (a === 'pular' ? 'pular' : 'rolar')))
  const trocarEstilo = () => {
    ac.estiloAndar = (ac.estiloAndar + 1) % estilosAndar.length
    try { localStorage.setItem(ESTILO, String(ac.estiloAndar)) } catch { /* ok */ }
    rotular()
  }

  // botões de toque (e mouse): coluna à direita, acima do botão de ação
  const caixa = document.createElement('div')
  caixa.id = 'acoesHeroi'
  const botao = (rotulo: string, aria: string, fn: () => void) => {
    const b = document.createElement('button')
    b.className = 'alvo-toque'; b.textContent = rotulo; b.setAttribute('aria-label', aria)
    b.addEventListener('click', e => { e.stopPropagation(); fn() })
    caixa.append(b); return b
  }
  let jogo: Game | null = null
  const bCorrer = botao('🏃', 'correr (Shift)', () => { correrToque = !correrToque; bCorrer.setAttribute('aria-pressed', String(correrToque)) })
  botao('⤴', 'pular (Espaço)', () => jogo && tentar(jogo, 'pular'))
  botao('↻', 'rolar (R)', () => jogo && tentar(jogo, 'rolar'))
  // B: monta perto da bicicleta, desce devagar (ela fica estacionada); longe, o herói caminha até ela
  const bicicletaTecla = (g: Game) => {
    const r = alternarBicicleta(ac, g.state.player, view.frente().x || view.frente().z ? Math.atan2(view.frente().x, view.frente().z) : 0)
    if (r === 'longe' && ac.estacionada) walkTo(g, ac.estacionada.pos)
    if (r === 'montou') { g.state.target = null; g.state.route = []; g.state.activeNpcFocus = null }
    bBike.setAttribute('aria-pressed', String(ac.bicicleta))
    bSino.hidden = !ac.bicicleta
    return r !== 'ocupado'
  }
  const bBike = botao('🚲', 'bicicleta (B)', () => { if (jogo && pode(jogo)) bicicletaTecla(jogo) })
  const bSino = botao('🔔', 'campainha (Espaço)', () => campainha())
  bSino.hidden = true
  const menu = document.createElement('div')
  menu.id = 'gestosMenu'; menu.hidden = true
  for (const x of gestosHeroi) {
    const b = document.createElement('button')
    b.textContent = `${x.tecla} · ${x.rotulo}`
    b.addEventListener('click', e => { e.stopPropagation(); if (jogo) tentar(jogo, 'gesto', x.gesto); menu.hidden = true })
    menu.append(b)
  }
  const bEstilo = document.createElement('button')
  bEstilo.addEventListener('click', e => { e.stopPropagation(); trocarEstilo() })
  menu.append(bEstilo)
  const rotular = () => { bEstilo.textContent = `T · andar: ${estilosAndar[ac.estiloAndar % estilosAndar.length].nome}` }
  rotular()
  botao('😊', 'gestos (1–6) e jeito de andar (T)', () => { menu.hidden = !menu.hidden })
  document.body.append(caixa, menu)

  return {
    tecla(key, g) {
      jogo = g
      if (!pode(g)) return false
      const k = key.toLowerCase()
      if (k === ' ' && ac.bicicleta) { campainha(); return true }
      if (k === ' ') return tentar(g, 'pular')
      if (k === 'r') return tentar(g, 'rolar')
      if (k === 'b') return bicicletaTecla(g)
      if (k === 't') { trocarEstilo(); return true }
      const gesto = gestosHeroi.find(x => x.tecla === k)
      if (gesto) return tentar(g, 'gesto', gesto.gesto)
      return false
    },
    quadro(g, movendo) {
      jogo = g
      ac.correndo = !ac.bicicleta && (correrToque || keys.has('shift'))
      if (movendo) moveu(ac)
      const estilo = estilosAndar[ac.estiloAndar % estilosAndar.length]
      g.state.pilotando = ac.bicicleta
      g.state.ritmo = ac.bicicleta || ac.correndo ? ritmoAcao(ac) : estilo.ritmo
      view.acaoHeroi.quadro = passoAcao(ac, g.state.t)
      somBicicleta(ac.bicicleta ? ac.pedal : null, ultimoFreio)
      document.body.dataset.bicicleta = String(ac.bicicleta)
    },
    pilotando: () => ac.bicicleta,
    passo(g, dt) {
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
        if (s.phase !== 'explorar' && s.phase !== 'regata') c = { acelerar: 0, frear: 1, virar: 0 }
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
