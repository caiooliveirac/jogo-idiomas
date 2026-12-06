// Robô que joga a aventura (T-04). Usado nos testes, no smoke headless e no vídeo (?bot=1).
import { catchable, choose, grab, objectivePos, setTarget, visibleChoices, sayFree, walkTo, type Game } from './game.ts'
import { dist } from './map.ts'

export interface BotOptions {
  /** Escolhas erradas antes da certa em cada nó; com >0 também pega um barco errado. */
  erros?: number
  /** Faz as perguntas de curiosidade. */
  perguntar?: boolean
  /** Corre pelo braço errado do Bächle antes. */
  bracoErrado?: boolean
  /** Primeiro ignora a Lena, depois volta para ajudar. */
  ignorar?: boolean
  /** Vai à padaria antes de chegar perto da Lena. */
  padariaPrimeiro?: boolean
  /** Responde com texto livre em vez de tocar na opção. */
  textoLivre?: boolean
}

export function botTick(g: Game, opt: BotOptions = {}) {
  const s = g.state
  if (s.phase === 'dialogo') {
    const cs = visibleChoices(g)
    const wrong = cs.find(c => !c.ok)
    if (wrong && s.nodeMistakes < (opt.erros ?? 0)) return choose(g, wrong)
    const info = cs.find(c => c.info)
    if (info && opt.perguntar) return choose(g, info)
    const ignore = cs.find(c => c.effect === 'ignorar')
    if (ignore && opt.ignorar && !s.flags.includes('ignorou')) return choose(g, ignore)
    const ok = cs.find(c => c.ok && !c.info && c.effect !== 'ignorar' && c.effect !== 'fechar' && !c.set?.includes('rennen:nein'))
      ?? cs.find(c => c.ok && !c.info && c.effect !== 'ignorar' && !c.set?.includes('rennen:nein'))
    if (!ok) return
    if (opt.textoLivre) { if (!sayFree(g, ok.producoes?.[0] ?? ok.de)) choose(g, ok); return }
    return choose(g, ok)
  }
  if (s.phase === 'regata') {
    const r = s.race!
    if (catchable(g)) return void grab(g)
    const aim = r.stuck ? r.mine.pos : { x: r.mine.pos.x - 1.5, z: r.mine.pos.z }
    return setTarget(g, { x: aim.x, z: aim.z - 1.0 })
  }
  if (s.phase !== 'explorar') return

  if (s.boat === 'fugindo' && (s.flags.includes('ajudando') || (s.flags.includes('ignorou') && s.flags.includes('reabriu')))) {
    if (opt.ignorar && s.flags.includes('ignorou') && !s.flags.includes('reabriu')) return setTarget(g, s.lena)
    // vai até 4 m do fim do braço errado (o jogo marca a 7 m), qualquer que seja a escala do mapa
    const fim = g.map.branchWrong[g.map.branchWrong.length - 1]
    if (opt.bracoErrado && !s.stats.wrongBranch && s.player.x > fim.x + 6) return setTarget(g, { x: fim.x + 4, z: fim.z - 0.8 })
    const real = s.boats.find(b => !b.decoy)
    const decoy = (opt.erros ?? 0) > 0 ? s.boats.find(b => b.decoy && !b.checked) : undefined
    const aim = decoy ?? real
    if (!aim) return
    if (catchable(g) === aim) return void grab(g)
    // Depois do desvio (ou de examinar barcos errados), o alvo parado pode
    // estar atrás de uma casa. Use a mesma rota pedestre do toque humano;
    // não recalcular o caminho em todo tick nem atravessar a padaria.
    if (!aim.moving) {
      const destination = s.route.at(-1) ?? s.target
      if (!destination || dist(destination, aim.pos) > 0.5) walkTo(g, aim.pos)
      return
    }
    return setTarget(g, { x: aim.pos.x + aim.dir.x * 1.2, z: aim.pos.z + aim.dir.z * 1.2 - (aim.dir.x ? 0.9 : 0) })
  }
  if (s.boat === 'fugindo' && s.flags.includes('ignorou')) {
    // passeia um pouco antes de mudar de ideia
    if (s.closedNear === 'lena') return setTarget(g, { x: 6 * (g.map.escala ?? 1), z: -16 * (g.map.escala ?? 1) })
    return setTarget(g, s.lena)
  }
  if (s.boat === 'antes' && opt.padariaPrimeiro && !s.flags.includes('padaria')) return setTarget(g, g.map.anchors.hug)
  if (s.boat === 'devolvido' && s.flags.includes('padaria') && !s.flags.includes('reencontro')) return setTarget(g, g.map.anchors.start)
  const p = objectivePos(g) ?? s.lena
  if (!s.target || dist(s.target, p) > 0.5) setTarget(g, p)
}

export function runBot(g: Game, step: (g: Game, dt: number) => void, opt: BotOptions = {}, maxT = 600, dt = 1 / 30) {
  while (g.state.phase !== 'fim' && g.state.t < maxT) {
    botTick(g, opt)
    step(g, dt)
  }
  return g.state
}
