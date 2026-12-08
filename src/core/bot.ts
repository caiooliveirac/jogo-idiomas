// Robô que joga a aventura (T-04). Usado nos testes, no smoke headless e no vídeo (?bot=1).
// Joga qualquer cidade: as regras da atividade (flags, ações, trilhas) vêm dos dados da cidade.
import { catchable, choose, faseExploravel, grab, npcPos, objectivePos, setTarget, visibleChoices, sayFree, walkTo, type Game } from './game.ts'
import { ancora, dist, trilhaDoMapa } from './map.ts'
import type { CorrentezaDef } from './atividades/index.ts'

export interface BotOptions {
  /** Escolhas erradas antes da certa em cada nó; com >0 também pega um barco errado. */
  erros?: number
  /** Faz as perguntas de curiosidade. */
  perguntar?: boolean
  /** Corre pelo ramo errado da trilha antes. */
  bracoErrado?: boolean
  /** Primeiro ignora o morador da atividade, depois volta para ajudar. */
  ignorar?: boolean
  /** Vai à missão parceira (ex.: o balcão) antes de chegar perto do morador da atividade. */
  padariaPrimeiro?: boolean
  /** Responde com texto livre em vez de tocar na opção. */
  textoLivre?: boolean
}

export function botTick(g: Game, opt: BotOptions = {}) {
  const s = g.state
  const a = g.city.atividades?.find((x): x is CorrentezaDef => x.tipo === 'correnteza')
  const f = a?.flags
  const ignorar = a?.acoes.ignorar ?? ''
  const recusou = f?.recusou ?? ''
  if (s.phase === 'dialogo') {
    const cs = visibleChoices(g)
    const wrong = cs.find(c => !c.ok)
    if (wrong && s.nodeMistakes < (opt.erros ?? 0)) return choose(g, wrong)
    const info = cs.find(c => c.info)
    if (info && opt.perguntar) return choose(g, info)
    const ignore = a ? cs.find(c => c.effect === ignorar) : undefined
    if (ignore && opt.ignorar && f && !s.flags.includes(f.ignorou)) return choose(g, ignore)
    const fora = (c: (typeof cs)[number]) => Boolean(a && (c.effect === ignorar || c.set?.includes(recusou)))
    const ok = cs.find(c => c.ok && !c.info && !fora(c) && c.effect !== 'fechar')
      ?? cs.find(c => c.ok && !c.info && !fora(c))
    if (!ok) return
    if (opt.textoLivre) { if (!sayFree(g, ok.producoes?.[0] ?? ok.de)) choose(g, ok); return }
    return choose(g, ok)
  }
  if (s.phase !== 'explorar' && faseExploravel(s.phase) && s.race) {
    const r = s.race
    if (catchable(g)) return void grab(g)
    const aim = r.stuck ? r.mine.pos : { x: r.mine.pos.x - 1.5, z: r.mine.pos.z }
    return setTarget(g, { x: aim.x, z: aim.z - 1.0 })
  }
  if (s.phase !== 'explorar') return
  if (!a || !f) {
    const p = objectivePos(g)
    // O objetivo é o morador com quem acabou de encerrar (capítulo seguinte do mesmo morador, ex.: a sessão
    // do Declan em Dublin): como um jogador, afasta-se um pouco para a conversa poder abrir de novo.
    if (p && s.closedNear && dist(p, npcPos(g, s.closedNear)) < 0.5) {
      const longe = { x: p.x + 4, z: p.z + 4 }
      const dest = s.route.at(-1) ?? s.target
      if (!dest || dist(dest, longe) > 0.5) walkTo(g, longe)
      return
    }
    if (!p) return
    // Rota pedestre (como o toque humano): em linha reta o robô empaca em rio e muro (ex.: o Liffey em Dublin).
    const dest = s.route.at(-1) ?? s.target
    if (!dest || dist(dest, p) > 0.5) walkTo(g, p)
    return
  }
  const npc = npcPos(g, a.npcId)

  if (s.boat === 'fugindo' && (s.flags.includes(f.ajudando) || (s.flags.includes(f.ignorou) && s.flags.includes(f.reabriu)))) {
    if (opt.ignorar && s.flags.includes(f.ignorou) && !s.flags.includes(f.reabriu)) return setTarget(g, npc)
    // vai até 4 m do fim do ramo errado (o jogo marca a 7 m), qualquer que seja a escala do mapa
    const errado = trilhaDoMapa(g.map, a.ramoErrado)
    const fim = errado[errado.length - 1]
    if (fim && opt.bracoErrado && !s.stats.wrongBranch && s.player.x > fim.x + 6) return setTarget(g, { x: fim.x + 4, z: fim.z - 0.8 })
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
  if (s.boat === 'fugindo' && s.flags.includes(f.ignorou)) {
    // passeia um pouco antes de mudar de ideia
    if (s.closedNear === a.npcId) return setTarget(g, { x: 6 * (g.map.escala ?? 1), z: -16 * (g.map.escala ?? 1) })
    return setTarget(g, npc)
  }
  const parceira = a.ancoraParceira ? ancora(g.map, a.ancoraParceira) : undefined
  if (s.boat === 'antes' && opt.padariaPrimeiro && parceira && !s.flags.includes(a.reencontroRequerFlag)) return setTarget(g, parceira)
  if (s.boat === 'devolvido' && s.flags.includes(a.reencontroRequerFlag) && !s.flags.includes(f.reencontro)) return setTarget(g, g.map.anchors.start)
  const p = objectivePos(g) ?? npc
  if (!s.target || dist(s.target, p) > 0.5) setTarget(g, p)
}

export function runBot(g: Game, step: (g: Game, dt: number) => void, opt: BotOptions = {}, maxT = 600, dt = 1 / 30) {
  while (g.state.phase !== 'fim' && g.state.t < maxT) {
    botTick(g, opt)
    step(g, dt)
  }
  return g.state
}
