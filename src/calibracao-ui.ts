import { calibrationMap as map, calibrationRoute as route } from './content/calibracao.ts'
import { strasbourg } from './content/strasbourg.ts'
import { newGame, nudge, setTarget, step } from './core/game.ts'
import { dist } from './core/map.ts'
import { createView } from './render/scene.ts'
import { bindStreetPointer } from './render/input.ts'

// Usa as mesmas entradas e o mesmo motor de rua. O circuito não inicia uma visita nem escreve no save.
const city = { ...strasbourg, id: 'calibracao', npcs: [], challenges: [] }
const canvas = document.querySelector<HTMLCanvasElement>('#cena')!
const panel = document.createElement('section')
panel.className = 'calibracao'
panel.innerHTML = `<h1>Circuito de escala</h1><p>Entre pela porta da padaria. Arraste para olhar e toque no chão ou use WASD para andar.</p>
  <output></output><div><button type="button">Percorrer circuito</button>${import.meta.env.PROD ? '<a href="./escala.json">Relatório JSON</a>' : ''}<a href="./">Voltar ao jogo</a></div>`
document.body.replaceChildren(canvas, panel)
const output = panel.querySelector('output')!, button = panel.querySelector('button')!
const view = createView(canvas, map, city)
let game = newGame(city, map, 'A1'), waypoint = 0, meters = 0, speed = 0, elapsed = 0, completed = false
const keys = new Set<string>()
function manual() {
  waypoint = 0
  completed = false
  button.textContent = 'Percorrer circuito'
}
function begin() {
  game = newGame(city, map, 'A1')
  meters = elapsed = 0
  keys.clear()
  completed = false
  waypoint = 1
  setTarget(game, route[1])
  button.textContent = 'Parar'
}
button.onclick = () => { if (waypoint) { manual(); setTarget(game, null) } else begin() }
bindStreetPointer(canvas, view, () => true, p => { manual(); setTarget(game, p) })
addEventListener('resize', view.resize)
addEventListener('keydown', e => {
  const k = e.key.toLowerCase()
  if (!['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(k)) return
  e.preventDefault()
  manual()
  keys.add(k)
})
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()))
addEventListener('blur', () => keys.clear())
let last = performance.now()
function draw(now: number) {
  const dt = Math.max(0, Math.min(0.25, (now - last) / 1000))
  last = now
  let traveled = 0
  const has = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
  const forward = has('w','arrowup') - has('s','arrowdown'), right = has('d','arrowright') - has('a','arrowleft')
  for (let remaining = dt; remaining > 0.00001;) {
    const tick = Math.min(remaining, 0.05)
    const from = game.state.player
    if (forward || right) nudge(game, view.movement(right, forward), tick)
    step(game, tick)
    const distance = dist(from, game.state.player)
    traveled += distance
    if (distance > 0) elapsed += tick
    if (waypoint && !game.state.target) {
      waypoint++
      if (waypoint < route.length) setTarget(game, route[waypoint])
      else { manual(); completed = true }
    }
    remaining -= tick
  }
  speed = dt > 0 ? traveled / dt : 0
  meters += traveled
  view.draw(game, dt)
  const framing = view.referenceFrame()
  output.textContent = (completed ? 'Circuito concluído · ' : '') + meters.toFixed(1) + ' m · ' + elapsed.toFixed(1) + ' s · ' + speed.toFixed(2) + ' m/s · altura de referência ' + Math.round(100 * framing.fraction) + '% da tela'
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
