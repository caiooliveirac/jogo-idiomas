// Executor reutilizável `correnteza` (#619): algo de um morador escapa por uma trilha de água → o jogador
// esclarece, alcança a peça certa (entre iscas) e devolve → o morador espera num ponto → reencontro →
// corrida opcional na mesma trilha com obstáculos. 100% parametrizado por dados (`CorrentezaDef`):
// nenhum nome de cidade, morador, lugar ou objeto mora aqui.
import { dist, moveToward, pathLength, pointAt, trilhaDoMapa, ancora, type MapData } from '../map.ts'
import { emptyNpcMemory } from '../storylets.ts'
import { recordItemProvenance, type Reward } from '../rpg.ts'
import type { Assist } from '../pedagogia.ts'
import type { Boat, Game, State } from '../game.ts'
import type { CityContent, Level, Vec } from '../types.ts'
import type {
  AtividadeBase, AtividadeRuntime, BarraAtividade, HostAtividade, InteracaoAtividade, PecaAtividade, PoseAtividadeNpc,
  ProgressoAtividade, StatusNpcAtividade, VisualAtividade,
} from './index.ts'

export interface TuningCorrenteza {
  /** Velocidade da peça na correnteza (m/s). */
  velocidade: number
  /** Vantagem inicial da peça principal (m). */
  vantagem: number
  /** Distância em que as peças aparecem; Infinity = sempre. */
  visivel: number
  /** Quanto a peça do rival espera em cada obstáculo na corrida (s). */
  esperaRival: number
}

export interface CorrentezaDef extends AtividadeBase {
  tipo: 'correnteza'
  /** Chave de `map.anchors` onde o morador brinca no começo (e volta para o reencontro). */
  anchorInicio: string
  /** Chave de `map.anchors` onde o morador espera depois da devolução. */
  anchorEspera: string
  /** Chaves de trilhas do mapa (`map.water`, `map.branchOk`…). */
  trilhaPrincipal: string
  ramoCerto: string
  ramoErrado: string
  /** Obstáculos da corrida, em metros ao longo da trilha principal. */
  obstaculos: number[]
  /** Iscas (peças erradas), em metros ao longo da trilha de fuga, com o papel (dono) de cada uma. */
  iscas: { s: number; papel: string }[]
  /** Papel da peça principal (dono) e da peça do jogador na corrida. */
  papeis: { principal: string; jogador: string }
  /** Nós de diálogo que a atividade abre. */
  nos: { pedido: string; devolucao: string; convite: string; fim: string }
  /** Chaves de `city.barks` disparadas. */
  barks: { grito: string; voltou: string; pecaErrada: string; presa: string; ramoErrado: string; reencontro: string; obstaculo: string }
  /** Efeitos de escolha (`Choice.effect`) que a atividade trata. */
  acoes: { ajudar: string; ignorar: string; devolver: string; corrida: string }
  /** Flags gravadas (nomes persistentes do save da cidade). */
  flags: {
    iniciado: string; falou: string; ajudando: string; ignorou: string; reabriu: string; saudou: string
    pego: string; preso: string; devolvido: string; amiga: string; amigaNova: string; recompensado: string
    reencontro: string; conviteAberto: string; venceu: string; perdeu: string; recusou: string
    /** Flags que encerram a corrida (inclui as de saves antigos). */
    corridaFeita: string[]
  }
  /** Textos em português da dica/caderno/log. `{npc}` não é usado: o texto já vem pronto da cidade. */
  textos: {
    corrida: string; corridaPresa: string; fim: string; pegarA1: string; pegar: string
    livreCarregando: string; livreEsperando: string
    antes: string; antesFeitoParceiro: string; presa: string; ignorou: string; grito: string; devolver: string
    parceiro: string; reencontro: string; concluidaComEstacao: string; concluida: string; padrao: string
    logMarcador: string; logSumiu: string; logSemSeta: string; logIscaErrada: string; logIgnorou: string; logCorridaB1: string
    rotuloPegar: string; rotuloEmpurrar: string
    fimFuga: string; fimCorrida: string
    fimVenceu: string; fimPerdeu: string
    resumoConcluido?: string
  }
  tuningPorNivel: Record<Level, TuningCorrenteza>
  /** Recompensas: chaves de `city.eventRewards` para eventos e recompensa direta da devolução. */
  recompensas: {
    devolver: Reward
    pegar: string
    venceu: string
    perdeu: string
    /** Item de lembrança da corrida e a história de procedência. */
    lembranca?: { item: string; historiaVenceu: string; historiaPerdeu: string; nota: string }
  }
  /** Desafio pedagógico do resgate e da corrida (ids em `city.challenges`). */
  desafioResgateId?: string
  desafioCorridaId?: string
  /** Só depois desta flag (ex.: outra missão concluída) o morador volta para o reencontro. */
  reencontroRequerFlag: string
  /** Distância do ponto inicial a partir da qual o reencontro dispara (m). */
  reencontroDistancia: number
  /** Raio em que a fuga começa quando o jogador se aproxima (m). */
  raioFuga: number
  /** Ponto (chave de `map.anchors`) da missão parceira, objetivo depois da devolução e antes de `reencontroRequerFlag`. */
  ancoraParceira?: string
  /** Cor da peça principal e da do jogador (dado para o render). */
  cores?: { principal: string; jogador: string; isca: string }
}

const RAIO_CAPTURA = 2.0

const t = (g: Game, d: CorrentezaDef) => d.tuningPorNivel[g.state.level]
const trilha = (m: MapData, nome: string) => trilhaDoMapa(m, nome)
const inicio = (g: Game, d: CorrentezaDef): Vec => ancora(g.map, d.anchorInicio) ?? g.map.anchors.start
const espera = (g: Game, d: CorrentezaDef): Vec => ancora(g.map, d.anchorEspera) ?? inicio(g, d)
const corridaFeita = (s: State, d: CorrentezaDef) => d.flags.corridaFeita.some(f => s.flags.includes(f))
const temF = (s: State, f: string) => s.flags.includes(f)
const ajudando = (s: State, d: CorrentezaDef) => s.boat === 'fugindo' && temF(s, d.flags.ajudando)

/** Trilha de fuga: do ponto do morador até o fim do ramo certo. */
export function trilhaFuga(m: MapData, d: CorrentezaDef): Vec[] {
  const agua = trilha(m, d.trilhaPrincipal), ok = trilha(m, d.ramoCerto), a = ancora(m, d.anchorInicio)
  if (!agua.length || !a) return []
  return [{ x: a.x, z: agua[0].z }, ...agua.slice(1), ...ok.slice(1)]
}

/** Trilha da corrida: do lado do morador até a bifurcação. */
export function trilhaCorrida(m: MapData, d: CorrentezaDef): Vec[] {
  const agua = trilha(m, d.trilhaPrincipal), a = ancora(m, d.anchorInicio)
  if (!agua.length || !a) return []
  return [{ x: a.x + 4, z: agua[0].z }, ...agua.slice(1)]
}

function pecaEm(path: Vec[], s: number, id: number, owner: string, moving: boolean, decoy: boolean): Boat {
  const p = pointAt(path, s)
  return { id, s, pos: { x: p.x, z: p.z }, dir: { x: p.dx, z: p.dz }, moving, decoy, owner }
}

function avancar(path: Vec[], b: Boat, ds: number) {
  const L = pathLength(path)
  b.s = Math.min(L, b.s + ds)
  const p = pointAt(path, b.s)
  b.pos = { x: p.x, z: p.z }
  b.dir = { x: p.dx, z: p.dz }
  return b.s >= L
}

const posNpc = (s: State, d: CorrentezaDef): Vec => s.posAtividade[d.npcId]
const moverNpc = (s: State, d: CorrentezaDef, p: Vec) => { s.posAtividade[d.npcId] = p }

function assistsDoResgate(h: HostAtividade, d: CorrentezaDef): Assist[] {
  const s = h.g.state, ch = h.desafio(d.desafioResgateId)
  const out: Assist[] = ch ? [...(s.challengeAssists[ch.id] ?? [])] : []
  const add = (a: Assist) => { if (!out.includes(a)) out.push(a) }
  if (h.g.city.tuning[s.level].marker) add('seta')
  if (h.g.city.tuning[s.level].gloss === 'sempre') add('glosa')
  return out
}

function comecarFuga(h: HostAtividade, d: CorrentezaDef) {
  const g = h.g, s = g.state, tu = t(g, d), lv = g.city.tuning[s.level]
  s.boat = 'fugindo'
  h.flag(d.flags.iniciado)
  s.memoryRevision++
  s.boats = [pecaEm(g.path, tu.vantagem, 0, d.papeis.principal, true, false),
    ...d.iscas.map((isca, i) => pecaEm(g.path, isca.s, i + 1, isca.papel, false, true))]
  h.bark(d.barks.grito, posNpc(s, d), 4)
  const chId = h.desafio(d.desafioResgateId)?.id
  if (lv.marker) h.recordAssist('seta', chId)
  if (lv.gloss === 'sempre') h.recordAssist('glosa', chId)
  if (lv.marker) h.logOnce(d.textos.logMarcador)
  if (tu.visivel !== Infinity) h.logOnce(d.textos.logSumiu)
  else if (!lv.marker) h.logOnce(d.textos.logSemSeta)
}

function comecarCorrida(h: HostAtividade, d: CorrentezaDef) {
  const g = h.g, s = g.state
  const mine = pecaEm(g.racePath, 0, d.iscas.length + 1, d.papeis.jogador, true, false)
  const hers = pecaEm(g.racePath, 0.6, d.iscas.length + 2, d.papeis.principal, true, false)
  s.race = { mine, hers, herWait: 0, stuck: false, cleared: [], herCleared: [], start: s.t }
  s.boats = [mine, hers]
  s.phase = 'regata'
  moverNpc(s, d, { x: hers.pos.x, z: hers.pos.z - 1.2 })
  s.player = moveToward(g.map, s.player, { x: mine.pos.x, z: mine.pos.z - 1.6 }, 50)
  if (s.level === 'B1') h.logOnce(d.textos.logCorridaB1)
}

function capturavel(g: Game): Boat | null {
  const s = g.state
  if (s.interior) return null
  if (s.phase === 'regata') return s.race?.stuck && dist(s.player, s.race.mine.pos) <= RAIO_CAPTURA ? s.race.mine : null
  if (s.phase !== 'explorar' || s.boat !== 'fugindo' || s.carrying) return null
  let best: Boat | null = null
  for (const b of s.boats) {
    if (b.checked) continue
    const dd = dist(s.player, b.pos)
    if (dd <= RAIO_CAPTURA && (!best || dd < dist(s.player, best.pos))) best = b
  }
  return best
}

export const correnteza: AtividadeRuntime<CorrentezaDef> = {
  tipo: 'correnteza',
  fases: ['regata'],

  iniciar(h, d, memoria) {
    const g = h.g, s = g.state, f = d.flags
    if (memoria.amiga && !s.flags.includes(f.amiga)) s.flags.push(f.amiga)
    const feito = s.flags.includes(f.devolvido) || s.completedStorylets.includes(d.id)
    const pego = !feito && (s.flags.includes(f.pego) || s.flags.includes(f.preso))
    const comecou = !feito && [f.iniciado, f.falou, f.ajudando, f.ignorou].some(x => s.flags.includes(x))
    const corrida = corridaFeita(s, d)
    if (!corrida) s.flags = s.flags.filter(x => x !== f.conviteAberto)
    let pos = { ...inicio(g, d) }
    if (feito) {
      for (const x of [f.devolvido, f.amiga]) if (!s.flags.includes(x)) s.flags.push(x)
      if (s.flags.includes(d.reencontroRequerFlag) && !corrida) { if (!s.flags.includes(f.reencontro)) s.flags.push(f.reencontro) }
      else if (!corrida) pos = { ...espera(g, d) }
    }
    moverNpc(s, d, pos)
    s.boat = feito ? 'devolvido' : pego ? 'pego' : comecou ? 'fugindo' : 'antes'
    s.carrying = pego
    g.path = trilhaFuga(g.map, d)
    g.racePath = trilhaCorrida(g.map, d)
    // O tempo fora da sessão não pune: a peça fica recuperável no fim da trilha.
    if (s.boat === 'fugindo') s.boats = [pecaEm(g.path, pathLength(g.path), 0, d.papeis.principal, false, false)]
  },

  explorar(h, d, dt) {
    const g = h.g, s = g.state, m = g.map, f = d.flags, tu = t(g, d)
    const near = (p: Vec) => dist(s.player, p) < h.talkRadius
    const a = inicio(g, d)
    if (s.boat === 'antes') {
      moverNpc(s, d, { x: a.x + Math.sin(s.t * 0.7) * 4, z: a.z })
      const p = posNpc(s, d)
      if (s.flags.includes(f.amiga) && !s.flags.includes(f.saudou) && dist(s.player, p) < 16) { h.flag(f.saudou); h.bark(d.barks.voltou, p, 4) }
      const destination = s.route.at(-1) ?? s.target
      const focusingOther = Boolean(s.activeNpcFocus && s.activeNpcFocus !== d.npcId)
      const walkingToOtherNpc = Boolean(destination && g.city.npcs.some(n => n.id !== d.npcId && dist(destination, n.at) <= h.talkRadius))
      const perto = dist(s.player, p) < d.raioFuga
      const explicito = s.activeNpcFocus === d.npcId || (!destination && near(p))
      if (!focusingOther && !walkingToOtherNpc && (s.freeExplore ? explicito && perto : perto || s.flags.includes(d.reencontroRequerFlag))) comecarFuga(h, d)
    }

    if (s.boat === 'fugindo') {
      const chId = h.desafio(d.desafioResgateId)?.id
      for (const b of s.boats) {
        if (!b.moving) continue
        if (avancar(g.path, b, tu.velocidade * dt)) { b.moving = false; h.recordAssist('escolha-guiada', chId); h.bark(d.barks.presa, b.pos, 5) }
      }
      const errado = trilha(m, d.ramoErrado), fimErrado = errado[errado.length - 1]
      if (fimErrado && (!s.freeExplore || s.activeNpcFocus === d.npcId) && !s.stats.wrongBranch && dist(s.player, fimErrado) < 7) {
        s.stats.wrongBranch = true
        s.stats.mistakes++
        h.bark(d.barks.ramoErrado, s.player, 7)
        const ch = h.desafio(d.desafioResgateId)
        if (ch) {
          const assists = assistsDoResgate(h, d)
          h.recordEvidence({ challengeId: ch.id, lang: g.city.lang, skill: 'leitura', ok: false, firstTry: false,
            assists: assists.length ? assists : ['nenhuma'], t: h.clock(), modalidade: ch.modalidade }, { alvo: ch.id })
        }
      }
      const p = posNpc(s, d)
      const talkable = !s.flags.includes(f.ajudando) || s.flags.includes(f.ignorou)
      if (near(p) && s.closedNear !== d.npcId && talkable && !s.flags.includes(f.falou)) { if (h.conversar(d.nos.pedido, d.npcId, [f.falou])) return true }
      else if (near(p) && s.closedNear !== d.npcId && s.flags.includes(f.ignorou) && !s.flags.includes(f.reabriu)) { if (h.conversar(d.nos.pedido, d.npcId, [f.reabriu])) return true }
      // Mundo não linear: quem escolheu ir até o morador no quadro reabre a conversa enquanto não ajuda.
      else if (s.activeNpcFocus === d.npcId && near(p) && s.closedNear !== d.npcId && !s.flags.includes(f.ajudando)) { h.abrirNo(d.nos.pedido, d.npcId); return true }
    }

    if (s.boat === 'pego' && s.carrying && near(posNpc(s, d)) && (!s.activeNpcFocus || s.activeNpcFocus === d.npcId) && s.closedNear !== d.npcId) {
      h.abrirNo(d.nos.devolucao, d.npcId)
      return true
    }
    // Depois de devolvido, o morador vai para o ponto de espera.
    if (s.boat === 'devolvido' && !s.flags.includes(f.reencontro)) moverNpc(s, d, moveToward(m, posNpc(s, d), espera(g, d), 3 * dt))
    return false
  },

  depoisDosMoradores(h, d, dt) {
    const g = h.g, s = g.state, m = g.map, f = d.flags
    const near = (p: Vec) => dist(s.player, p) < h.talkRadius
    const a = inicio(g, d)
    if (!corridaFeita(s, d)) {
      // Reencontro: as duas missões feitas e o jogador longe do ponto inicial → o morador volta lá.
      if (s.boat === 'devolvido' && s.flags.includes(d.reencontroRequerFlag) && !s.flags.includes(f.reencontro) && dist(s.player, a) > d.reencontroDistancia) {
        h.flag(f.reencontro)
        h.bark(d.barks.reencontro, a, 5)
      }
      if (s.flags.includes(f.reencontro)) {
        moverNpc(s, d, moveToward(m, posNpc(s, d), a, 3.2 * dt))
        const p = posNpc(s, d)
        if (near(p) && dist(p, a) < 1 && !s.flags.includes(f.conviteAberto) && !s.convite &&
          (!s.activeNpcFocus || s.activeNpcFocus === d.npcId)) {
          if (h.conversar(d.nos.convite, d.npcId, [f.conviteAberto])) return
        }
      }
    }
    const p = posNpc(s, d)
    if (s.freeExplore && s.activeNpcFocus === d.npcId && s.closedNear !== d.npcId && near(p) && s.boat === 'devolvido' && s.phase === 'explorar') {
      h.abrirConhecimento(d.npcId)
    }
    if (s.phase === 'explorar' && s.activeNpcFocus === d.npcId && !s.target && !ajudando(s, d) && !near(posNpc(s, d))) h.walkTo(posNpc(s, d))
  },

  passoFase(h, d, dt) {
    const g = h.g, s = g.state, r = s.race
    if (!r) return
    const tu = t(g, d), obst = d.obstaculos
    const speed = 1.7
    if (r.mine.moving) {
      const hit = obst.find(c => r.mine.s < c && r.mine.s + speed * dt >= c && !r.cleared.includes(c))
      if (hit !== undefined) { r.mine.s = hit; r.mine.moving = false; r.stuck = true; h.bark(d.barks.obstaculo, posNpc(s, d), 3) }
      else avancar(g.racePath, r.mine, speed * dt)
    }
    if (r.herWait > 0) r.herWait -= dt
    else {
      const hit = obst.find(c => r.hers.s < c && r.hers.s + speed * dt >= c && !r.herCleared.includes(c))
      if (hit !== undefined) { r.hers.s = hit; r.herCleared.push(hit); r.herWait = tu.esperaRival }
      else avancar(g.racePath, r.hers, speed * dt)
    }
    moverNpc(s, d, moveToward(g.map, posNpc(s, d), { x: r.hers.pos.x, z: r.hers.pos.z - 1.2 }, 5 * dt))
    const L = pathLength(g.racePath)
    if (r.mine.s >= L || r.hers.s >= L) {
      const won = r.mine.s >= L && r.hers.s < L
      h.flag(won ? d.flags.venceu : d.flags.perdeu)
      h.stat('folego', 3)
      const reward = g.city.eventRewards?.[won ? d.recompensas.venceu : d.recompensas.perdeu]
      h.award(reward)
      const lem = d.recompensas.lembranca
      if (lem && reward?.item === lem.item) {
        recordItemProvenance(s.hero, lem.item, {
          city: g.city.id, npc: d.npcId,
          story: won ? lem.historiaVenceu : lem.historiaPerdeu,
          note: g.rpg.items.find(i => i.id === lem.item)?.utility ?? lem.nota,
        })
      }
      s.stats.raceTime = s.t - r.start
      s.boats = []
      s.race = null
      s.talking = d.npcId
      h.abrirNo(d.nos.fim)
    }
  },

  efeito(h, d, effect, ctx) {
    const s = h.g.state, f = d.flags
    if (effect === d.acoes.ajudar) { h.flag(f.ajudando); if (ctx.focado) s.activeNpcFocus = ctx.near; return true }
    if (effect === d.acoes.ignorar) { h.flag(f.ignorou); h.logOnce(d.textos.logIgnorou); return true }
    if (effect === d.acoes.devolver) {
      h.award(d.recompensas.devolver)
      s.boat = 'devolvido'
      s.carrying = false
      h.flag(f.devolvido)
      h.flag(f.amigaNova)
      if (!s.completedStorylets.includes(d.id)) s.completedStorylets.push(d.id)
      const mem = s.npcMemory[d.npcId] ??= emptyNpcMemory()
      mem.interactions++
      mem.affinity = Math.max(mem.affinity + 1, 1)
      if (!mem.completed.includes(d.id)) mem.completed.push(d.id)
      return true
    }
    if (effect === d.acoes.corrida) { comecarCorrida(h, d); return true }
    return false
  },

  agarrar(h, d) {
    const g = h.g, s = g.state, b = capturavel(g)
    if (!b) return false
    if (s.phase === 'regata' && s.race) {
      s.race.stuck = false
      s.race.cleared.push(s.race.mine.s)
      s.race.mine.moving = true
      return true
    }
    const ch = h.desafio(d.desafioResgateId)
    const assists = assistsDoResgate(h, d)
    // Ao prender na grade, o HUD informa em português exatamente onde buscar.
    if (!b.moving && !assists.includes('escolha-guiada')) assists.push('escolha-guiada')
    const finais: Assist[] = assists.length ? assists : ['nenhuma']
    if (b.decoy) {
      b.checked = true
      s.stats.mistakes++
      s.stats.wrongBoat++
      h.bark(d.barks.pecaErrada, posNpc(s, d), 6)
      if (ch) {
        h.recordEvidence({ challengeId: ch.id, lang: g.city.lang, skill: 'leitura', ok: false,
          firstTry: s.stats.wrongBoat === 1 && !s.stats.wrongBranch, assists: finais, t: h.clock(), modalidade: ch.modalidade }, { alvo: ch.id })
      }
      h.logOnce(d.textos.logIscaErrada)
      return false
    }
    h.flag(b.moving ? d.flags.pego : d.flags.preso)
    h.stat('folego', 3)
    // O resgate pode precisar ser refeito após fechar antes de devolver, mas o prêmio não.
    if (!s.flags.includes(d.flags.recompensado)) {
      h.award(g.city.eventRewards?.[d.recompensas.pegar])
      h.flag(d.flags.recompensado)
    }
    if (ch) {
      const firstTry = s.stats.wrongBoat === 0 && !s.stats.wrongBranch
      const hasCue = s.boatCue && s.flags.includes(d.flags.ajudando)
      h.recordEvidence({
        challengeId: ch.id, lang: g.city.lang, skill: 'leitura', ok: true, firstTry,
        assists: finais, t: h.clock(), modalidade: ch.modalidade,
        apenasConclusao: !hasCue && !assists.length,
        detalhe: hasCue
          ? 'Identificou o barco após a pista escrita (não mede escuta).'
          : 'Resgatou o barco sem pista linguística de identificação confirmada.',
      }, { alvo: ch.id })
      delete s.challengeAssists[ch.id]
    }
    s.stats.raceTime = s.t
    s.boats = s.boats.filter(x => !x.decoy && x !== b)
    s.carrying = true
    s.closedNear = null
    s.target = null
    s.route = []
    s.boat = 'pego'
    s.memoryRevision++
    return true
  },

  interacao(g, d): InteracaoAtividade | null {
    const b = capturavel(g)
    if (!b) return null
    return { atividadeId: d.id, acao: g.state.phase === 'regata' ? 'empurrar' : 'pegar', rotulo: g.state.phase === 'regata' ? d.textos.rotuloEmpurrar : d.textos.rotuloPegar, at: b.pos }
  },

  npcPos(g, d, id) { return id === d.npcId ? g.state.posAtividade[d.npcId] : undefined },

  pose(g, d, id): PoseAtividadeNpc | null {
    if (id !== d.npcId) return null
    const s = g.state, p = s.posAtividade[d.npcId]
    if (!p) return null
    const fugindo = s.boats.find(b => b.moving && !b.decoy)
    if (s.boat === 'fugindo' && fugindo) return { pos: p, olhaPara: fugindo.pos, andando: false, gesto: g.city.tuning[s.level].marker ? 'aponta' : undefined }
    if (s.phase === 'regata' && s.race) return { pos: p, olhaPara: s.race.hers.pos, andando: true }
    const andando = s.boat === 'antes' || (s.boat === 'devolvido' && dist(p, s.flags.includes(d.flags.reencontro) ? inicio(g, d) : espera(g, d)) > 0.3)
    return { pos: p, olhaPara: dist(s.player, p) < 4 ? s.player : null, andando }
  },

  ocupado(g, d) { return g.state.carrying || ajudando(g.state, d) },
  mantemFoco(g, d, near) { return near === d.npcId && ajudando(g.state, d) },
  desafioAtivo(g, d) { return !g.state.interior && g.state.boat === 'fugindo' ? g.city.challenges?.find(c => c.id === d.desafioResgateId) : undefined },
  correndo(g) { return g.state.phase === 'regata' || g.state.boat === 'fugindo' },

  objetivoFoco(g, d) {
    const s = g.state
    if (s.activeNpcFocus === d.npcId && ajudando(s, d)) return s.boats.find(b => !b.decoy)?.pos ?? null
    return undefined
  },

  objetivo(g, d) {
    const s = g.state, p = s.posAtividade[d.npcId]
    if (s.phase === 'regata') return s.race?.stuck ? s.race.mine.pos : null
    if (ajudando(s, d)) return s.boats.find(b => !b.decoy)?.pos ?? null
    if (s.boat === 'fugindo' || s.boat === 'pego' || s.boat === 'antes') return s.boat === 'antes' && s.flags.includes(d.reencontroRequerFlag) ? null : p
    if (!s.flags.includes(d.reencontroRequerFlag)) return (d.ancoraParceira ? ancora(g.map, d.ancoraParceira) : undefined) ?? null
    if (!corridaFeita(s, d) && s.flags.includes(d.flags.reencontro)) return p
    if (corridaFeita(s, d)) return g.map.stations?.[0]?.at ?? null
    return null
  },

  dicaFoco(g, d) {
    if (g.state.activeNpcFocus === d.npcId && ajudando(g.state, d)) return g.state.level === 'A1' ? d.textos.pegarA1 : d.textos.pegar
    return undefined
  },

  dicaLivre(g, d) {
    const s = g.state
    if (s.boat === 'pego') return d.textos.livreCarregando
    if (ajudando(s, d)) return d.textos.livreEsperando
    return undefined
  },

  dica(g, d) {
    const s = g.state, x = d.textos
    if (s.phase === 'regata') return s.race?.stuck ? x.corridaPresa : x.corrida
    if (s.phase === 'fim') return x.fim
    return undefined
  },

  visual(g, d): VisualAtividade {
    const s = g.state, tu = t(g, d)
    const visivel = (b: Boat) => s.phase === 'regata' || dist(s.player, b.pos) <= tu.visivel
    const cor = (b: Boat) => b.owner === d.papeis.jogador ? d.cores?.jogador : b.decoy ? d.cores?.isca : d.cores?.principal
    const pecas: PecaAtividade[] = s.boats.map(b => ({ id: b.id, pos: b.pos, dir: b.dir, papel: b.owner ?? '', cor: cor(b), visivel: visivel(b), movendo: b.moving, principal: !b.decoy && b.owner === d.papeis.principal }))
    const corrida = g.racePath.length ? g.racePath : trilhaCorrida(g.map, d)
    return {
      atividadeId: d.id, tipo: d.tipo, npcId: d.npcId,
      trilhas: [d.trilhaPrincipal, d.ramoCerto, d.ramoErrado].map(n => trilha(g.map, n)).filter(p => p.length),
      velocidade: tu.velocidade, pecas,
      obstaculos: corrida.length ? d.obstaculos.map(c => { const p = pointAt(corrida, c); return { x: p.x, z: p.z } }) : [],
      marcador: g.city.tuning[s.level].marker && s.boat === 'fugindo',
    }
  },

  barra(g, d): BarraAtividade | null {
    const s = g.state
    const real = s.phase === 'regata'
      ? s.race?.mine
      : s.boat === 'fugindo' && s.flags.includes(d.flags.ajudando) ? s.boats.find(b => !b.decoy) : undefined
    if (!real) return null
    const path = s.phase === 'regata' ? g.racePath : g.path
    const L = pathLength(path)
    if (L <= 0) return null
    return {
      progresso: real.s / L,
      secundario: s.phase === 'regata' && s.race ? s.race.hers.s / L : null,
      fim: s.phase === 'regata' ? d.textos.fimCorrida : d.textos.fimFuga,
    }
  },

  subtituloFim(g, d): string | undefined {
    const s = g.state
    if (s.flags.includes(d.flags.venceu)) return d.textos.fimVenceu
    if (s.flags.includes(d.flags.perdeu)) return d.textos.fimPerdeu
    return undefined
  },

  desafioEmCurso(g, d, challengeId): boolean {
    const s = g.state
    return Boolean(d.desafioResgateId && challengeId === d.desafioResgateId && (s.boat === 'fugindo' || s.boat === 'pego'))
  },

  progresso(g, d): ProgressoAtividade {
    const s = g.state, f = d.flags
    const devolveu = s.flags.includes(f.devolvido) || s.flags.includes(f.amiga)
    const correu = corridaFeita(s, d)
    const etapa = s.phase === 'regata' ? 'corrida' : s.boat === 'antes' ? (devolveu ? 'amiga' : 'inicio') : s.boat === 'fugindo' ? 'fuga' : s.boat === 'pego' ? 'devolver' : correu ? 'concluida' : s.flags.includes(f.reencontro) ? 'reencontro' : 'espera'
    const npc = g.city.npcs.find(n => n.id === d.npcId)
    return { atividadeId: d.id, npcId: d.npcId, titulo: d.titulo ?? (npc ? g.city.speakers[npc.who] ?? d.npcId : d.npcId),
      feitos: Number(devolveu) + Number(correu), total: 2, etapa, concluida: devolveu && correu, aberta: s.flags.includes(f.reencontro) && !correu }
  },

  status(g, d): StatusNpcAtividade {
    const s = g.state, f = d.flags, p = correnteza.progresso(g, d)
    const feito = s.flags.includes(f.devolvido) || s.completedStorylets.includes(d.id)
    const conhecido = feito || s.flags.includes(f.amiga)
    const chs = g.city.challenges ?? []
    const chFeito = (id: string) => chs.find(c => c.id === id)?.contexto.fimFlags?.some(fl => s.flags.includes(fl)) ?? false
    const desafioId = feito && s.flags.includes(f.reencontro) && d.desafioCorridaId && !chFeito(d.desafioCorridaId)
      ? d.desafioCorridaId
      : d.desafioResgateId
    const afinidade = s.npcMemory[d.npcId]?.affinity ?? (conhecido ? 1 : 0)
    return {
      npcId: d.npcId,
      conhecido,
      visivelNoMapa: conhecido || s.hero.skills.includes('orientacao'),
      aberto: p.aberta,
      etapa: p.etapa,
      feito,
      disponivel: true,
      afinidade,
      desafioId,
      ...(feito && d.textos.resumoConcluido ? { resumo: d.textos.resumoConcluido } : {}),
    }
  },

  ofereceInicio() { return true },

  declaredFlags(d) {
    const { corridaFeita: cf, ...rest } = d.flags
    return [...new Set([...Object.values(rest), ...cf])]
  },
  requiredNodes(d) { return Object.values(d.nos) },
  acoes(d) { return Object.values(d.acoes) },
  flagsDaAcao(d, acao) {
    const f = d.flags
    if (acao === d.acoes.ajudar) return [f.ajudando]
    if (acao === d.acoes.ignorar) return [f.ignorou]
    if (acao === d.acoes.devolver) return [f.devolvido, f.amigaNova]
    if (acao === d.acoes.corrida) return [f.venceu, f.perdeu]
    return []
  },
  barksUsados(d) { return Object.values(d.barks) },

  validate(d, city: CityContent, map: MapData) {
    const err: string[] = []
    const where = `${city.id}: atividade ${d.id}`
    if (!city.npcs.some(n => n.id === d.npcId)) err.push(`${where}: NPC ${d.npcId} não existe em city.npcs (NPC fictício)`)
    for (const k of [d.anchorInicio, d.anchorEspera, ...(d.ancoraParceira ? [d.ancoraParceira] : [])]) if (!ancora(map, k)) err.push(`${where}: âncora ${k} ausente no mapa`)
    for (const k of [d.trilhaPrincipal, d.ramoCerto, d.ramoErrado]) if (trilha(map, k).length < 2) err.push(`${where}: trilha ${k} ausente no mapa`)
    for (const id of [d.desafioResgateId, d.desafioCorridaId]) if (id && !city.challenges?.some(c => c.id === id)) err.push(`${where}: desafio ${id} ausente`)
    for (const lv of ['A1', 'A2', 'B1'] as Level[]) {
      if (!d.tuningPorNivel[lv]) err.push(`${where}: tuning ${lv} ausente`)
      for (const n of Object.values(d.nos)) if (!city.dialog[lv]?.[n]) err.push(`${where}: nó ${n} ausente em ${lv}`)
    }
    for (const k of [d.recompensas.pegar, d.recompensas.venceu, d.recompensas.perdeu]) if (!city.eventRewards?.[k]) err.push(`${where}: recompensa ${k} ausente em eventRewards`)
    return err
  },

  panelEntries(g, d) { return [correnteza.progresso(g, d)] },

  mapMarks(g, d) {
    const st = correnteza.status(g, d), p = g.state.posAtividade[d.npcId]
    if (!st.visivelNoMapa || !p) return []
    const npc = g.city.npcs.find(n => n.id === d.npcId)
    return [{ at: p, nome: npc ? g.city.speakers[npc.who] ?? d.npcId : d.npcId, tipo: 'morador' as const }]
  },

  npcZone(g, d) {
    const p = g.state.posAtividade[d.npcId], a = ancora(g.map, d.anchorInicio)
    if (!p) return null
    return g.state.boat === 'antes' && a ? { pos: p, band: [{ x: a.x - 4, z: a.z }, { x: a.x + 4, z: a.z }] } : { pos: p }
  },
}

/** Texto de dica do passo guiado (sem foco nem modo livre). `fio` = próximo passo do caderno, se houver. */
export function dicaGuiada(g: Game, d: CorrentezaDef, fio: string | null): string {
  const s = g.state, x = d.textos, f = d.flags
  if (s.boat === 'antes') return s.flags.includes(d.reencontroRequerFlag) ? fio ?? x.antesFeitoParceiro : x.antes
  if (s.boat === 'fugindo') {
    if (s.boats.find(b => !b.decoy && !b.moving)) return x.presa
    if (s.flags.includes(f.ignorou)) return x.ignorou
    if (s.flags.includes(f.ajudando)) return s.level === 'A1' ? x.pegarA1 : x.pegar
    return x.grito
  }
  if (s.boat === 'pego') return x.devolver
  if (!s.flags.includes(d.reencontroRequerFlag)) return x.parceiro
  if (!corridaFeita(s, d) && s.flags.includes(f.reencontro)) return x.reencontro
  if (corridaFeita(s, d)) return fio ?? (g.map.stations?.length ? x.concluidaComEstacao : x.concluida)
  return fio ?? x.padrao
}
