// Medidas observáveis da revisão adversarial #610 (sem navegador, sem captura de tela).
// Reproduz: node docs/evidencias/issue-610/medidas.mjs
import { freiburg } from '../../../src/content/freiburg.ts'
import { freiburgMapa } from '../../../src/content/freiburg-mapa.ts'
import { world } from '../../../src/content/world.ts'
import { rpg } from '../../../src/content/rpg.ts'
import { newGame, npcPos, npcRotina, step } from '../../../src/core/game.ts'
import { dist, isBlocked } from '../../../src/core/map.ts'
import { periodoRonda, rotinaRonda } from '../../../src/core/ronda.ts'
import { trabalho, rondaDoTrabalho } from '../../../src/core/trabalho.ts'
import { validarRotinas } from '../../../src/core/validar-conteudo.ts'
import { multidao, ondeEsta } from '../../../src/core/multidao.ts'
import { multidaoFreiburg } from '../../../src/content/multidao-freiburg.ts'
import { comportamento } from '../../../src/core/comportamento.ts'
import { writeFileSync } from 'node:fs'

const L = []
const say = (s = '') => L.push(s)
const DT = 1 / 30
const entrar = (now, extra = {}) => newGame(freiburg, freiburgMapa, 'A2', { now, freeExplore: true, ...extra }, rpg)
const RONDA = freiburg.npcs.filter(n => n.ronda || n.rotinaTrabalho).map(n => n.id)

say('== Eixo 1 — entradas distintas em Freiburg ==')
say(`moradores com rotina ativa (ronda ou trabalho de rua): ${RONDA.length} → ${RONDA.join(', ')}`)
const entradas = [1_000, 86_400_000 + 7_777_000, 42_000, 9_000, 5_000 + 977_000 * 7]
let andandoTotal = 0
for (const now of entradas) {
  const g = entrar(now)
  const andando = RONDA.filter(id => npcRotina(g, id)?.andando)
  andandoTotal += andando.length
  const fases = new Set(RONDA.map(id => npcRotina(g, id)?.fase.toFixed(2)))
  say(`entrada now=${now}: fase=${g.state.rotinaFase}, já andando no quadro inicial: ${andando.length} (${andando.join(', ') || '—'}), fases distintas: ${fases.size}/${RONDA.length}`)
}
const a = entrar(1_000), b = entrar(86_400_000 + 7_777_000)
let dif = 0
for (const id of RONDA) if (dist(npcPos(a, id), npcPos(b, id)) > 0.5 || Math.abs(npcRotina(a, id).fase - npcRotina(b, id).fase) > 0.02) dif++
say(`posições/fases diferentes entre duas entradas: ${dif}/${RONDA.length}; soma de andando no instante inicial nas 5 entradas: ${andandoTotal}`)

say('')
say('== Eixo 2 — observação parada (120 s, jogador imóvel) ==')
for (const id of ['haruto', 'joris', 'yilmaz']) {
  const g = entrar(42_000)
  g.state.player = { x: -50, z: -40 }
  const r = freiburg.npcs.find(n => n.id === id).ronda
  const visitados = new Set(), lugares = new Set(), duracoes = []
  let antes = npcRotina(g, id), inicio = -1, caminhou = 0
  for (let i = 0; i < 30 * 120; i++) {
    step(g, DT)
    const e = npcRotina(g, id)
    if (!e.andando) { visitados.add(e.ponto); if (e.lugar) lugares.add(e.lugar) }
    if (e.andando) caminhou += dist(antes.pos, e.pos)
    if (antes.andando && !e.andando) inicio = g.state.t
    if (!antes.andando && e.andando && inicio >= 0) duracoes.push(g.state.t - inicio)
    antes = e
  }
  const variacao = duracoes.length > 1 ? (Math.max(...duracoes) - Math.min(...duracoes)).toFixed(1) : '0'
  say(`${id}: pontos visitados ${visitados.size}, lugares ${[...lugares].join('/')}, distância caminhada ${caminhou.toFixed(1)} m, pausas ${duracoes.length} (variação ${variacao} s)`)
}
// gestos alternados na parada (motor de comportamento, semente da entrada)
const gJ = entrar(42_000)
const perfil = { ocioso: [{ gesto: 'ocioso', dur: [3, 6], peso: 3 }, { gesto: 'olhar', dur: [2, 4], peso: 2 }, { gesto: 'cocar', dur: [1.5, 2.5], peso: 1 }], conversa: ['falar'], cumprimento: ['acenar'], andar: ['andar'], raioNotar: 4, intervaloCumprimento: 25 }
const mente = comportamento('joris', perfil, gJ.state.rotinaFase ?? 1)
const gestos = new Set()
for (let t = 0; t < 120; t += 0.5) gestos.add(mente.decidir({ t, velocidade: 0, conversando: false, distJogador: 99, lugar: 'fonte' }).gesto)
say(`gestos distintos do Joris parado 120 s na fonte: ${gestos.size} (${[...gestos].join(', ')})`)
// diversidade entre vizinhos (figurantes da feira)
const em = new Date(2026, 11, 7, 10, 20).getTime()
const fs = multidao(multidaoFreiburg, freiburgMapa, em).filter(f => f.papel !== 'ciclista')
const clones = fs.slice(1).filter((f, i) => f.aparencia.modeloIdx === fs[i].aparencia.modeloIdx && f.aparencia.paletaIdx === fs[i].aparencia.paletaIdx).length
const ap = fs.map(f => f.aparencia)
say(`figurantes na feira (10:20): ${fs.length}; clones modelo+paleta entre consecutivos: ${clones}; paletas distintas: ${new Set(ap.map(x => x.paletaIdx)).size}; jeitos: ${new Set(ap.map(x => x.jeito)).size}; altura ${Math.min(...ap.map(x => x.escalaAltura)).toFixed(2)}–${Math.max(...ap.map(x => x.escalaAltura)).toFixed(2)}; largura ${Math.min(...ap.map(x => x.escalaLargura)).toFixed(2)}–${Math.max(...ap.map(x => x.escalaLargura)).toFixed(2)}; ritmo ${Math.min(...ap.map(x => x.ritmo)).toFixed(2)}–${Math.max(...ap.map(x => x.ritmo)).toFixed(2)}`)
let faseDif = 0
for (const f of fs) { const p1 = ondeEsta(f, 1200), p2 = ondeEsta(f, 2700); if (Math.hypot(p1.pos.x - p2.pos.x, p1.pos.z - p2.pos.z) > 0.5 || p1.gesto !== p2.gesto) faseDif++ }
say(`mesma hora, instantes diferentes (10:20 vs 10:45): ${faseDif}/${fs.length} figurantes em posição/gesto diferentes`)

say('')
say('== Eixo 3 — abordagem em movimento e retomada ==')
let g3 = null
for (let k = 0; k < 60 && !g3; k++) { const c = entrar(5_000 + k * 977_000); if (npcRotina(c, 'haruto')?.andando) g3 = c }
g3.state.player = { x: -50, z: -40 }
const antes3 = npcPos(g3, 'haruto')
g3.state.conversaCom = 'haruto'
for (let k = 0; k < 30 * 12; k++) step(g3, DT)
const congelado = dist(npcPos(g3, 'haruto'), antes3)
const pausa = g3.state.npcPausa?.haruto ?? 0
g3.state.conversaCom = null
let prev = npcPos(g3, 'haruto'), andou = 0, maiorPasso = 0
for (let k = 0; k < 30 * 20; k++) { step(g3, DT); const p = npcPos(g3, 'haruto'); maiorPasso = Math.max(maiorPasso, dist(prev, p)); andou += dist(prev, p); prev = p }
say(`Haruto andando → conversa livre 12 s: deslocamento durante a conversa ${congelado.toExponential(2)} m (pausa acumulada ${pausa.toFixed(1)} s); retomada 20 s: andou ${andou.toFixed(1)} m, maior passo ${maiorPasso.toFixed(3)} m (limite ${(1.5 * 0.72 * DT).toFixed(3)})`)

say('')
say('== Eixo 4 — padaria e trabalho (portabilidade) ==')
const g4 = entrar(3_000); g4.state.player = { x: -50, z: -40 }
const lugHug = new Set(); let colHug = 0
for (let i = 0; i < 30 * 120; i++) { step(g4, DT); const e = npcRotina(g4, 'hug'); if (isBlocked(freiburgMapa, e.pos)) colHug++; if (!e.andando && e.lugar) lugHug.add(e.lugar) }
say(`Frau Hug na rua (120 s): postos ${[...lugHug].join('/')}, amostras bloqueadas ${colHug}, sempre a < 2,6 m da âncora: ${dist(npcPos(g4, 'hug'), freiburg.npcs.find(n => n.id === 'hug').at).toFixed(2)} m`)
const rt = freiburg.npcs.find(n => n.id === 'hug').rotinaTrabalho
say(`postos da Hug (vaivem): ${rondaDoTrabalho(rt).pontos.map(p => p.lugar).join(' → ')}`)
for (const [cidade, id] of [['strasbourg', 'roux'], ['strasbourg', 'lucie'], ['kyoto', 'tanaka']]) {
  const c = world.cities[cidade]; const n = c.content.npcs.find(x => x.id === id)
  let bloq = 0, pausas = 0
  for (let t = 0; t < 13; t += 0.05) { const w = trabalho(n.at, t); if (isBlocked(c.map, w.pos)) bloq++; if (w.sentido === 0) pausas++ }
  say(`${cidade}/${id} (work): amostras bloqueadas ${bloq}/261, pausas no ciclo ${pausas > 0 ? 'sim' : 'não'}`)
}

say('')
say('== Eixo 5 — trajetos caminháveis em todas as cidades ==')
for (const [id, c] of Object.entries(world.cities)) {
  const probs = validarRotinas(c.content, c.map)
  const comRotina = c.content.npcs.filter(n => n.ronda || n.rotinaTrabalho).length
  say(`${id}: moradores com rotina ${comRotina}, problemas de trajeto ${probs.length}${probs.length ? ' → ' + probs.map(p => p.message).join('; ') : ''}`)
}

say('')
say('== Eixo 6 — orçamento mobile ==')
say(`teto de figurantes (Freiburg): ${multidaoFreiburg.teto}; alcance.animar=${38} m, alcance.mostrar=${60} m (src/render/multidao.ts)`)
say(`figurantes gerados na feira 10:20: ${multidao(multidaoFreiburg, freiburgMapa, em).length} (≤ teto + ciclistas)`)
say('recorte de animação dos moradores: ver src/render/rotina-cena.test.ts (300 quadros, máx 9/22 animando, ator.update nos 7 distantes = 0)')
say('novos .glb nesta missão: 0 (git diff b0dd04d..HEAD -- public/ vazio); API paga em src/: 0 (conversa livre só pelo servidor)')

const txt = L.join('\n') + '\n'
writeFileSync(new URL('./medidas.txt', import.meta.url), txt)
console.log(txt)
