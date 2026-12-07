// Circuito do jogo em Node, com o mesmo ator, câmera, colisores e movimento da cena.
import * as T from 'three'
import { calibrationMap as map, calibrationDoor as door, calibrationRoute as route, calibrationObstacle as obstacle } from '../src/content/calibracao.ts'
import { escala } from '../src/core/escala.ts'
import { benchSeat, cameraSolids, shopCounter } from '../src/core/ambiente.ts'
import { buildingSolids } from '../src/core/entrada.ts'
import { world } from '../src/content/world.ts'
import { sideAngle } from '../src/core/entrada.ts'
import { freiburg } from '../src/content/freiburg.ts'
import { newGame, nudge, setTarget, step } from '../src/core/game.ts'
import { dist, isBlocked, moveToward, pathLength } from '../src/core/map.ts'
import { person, updatePlayer } from '../src/render/person.ts'
import { facade } from '../src/render/facade.ts'
import { streetCamera } from '../src/render/camera.ts'

const dt = 1 / 30
const args = process.argv.slice(2)
if (args.some(a => a !== '--json')) throw Error('Uso: npm run escala -- [--json]')
const metrics = []
function record(id, value, scenario, limits = escala.limites[id]) {
  if (!Array.isArray(limits) || limits.length !== 2) throw Error('Faltam limites para ' + id)
  const ok = Number.isFinite(value) && value >= limits[0] && value <= limits[1]
  metrics.push({ id, scenario, value, limits, ok })
}
function check(id, condition, scenario) { record(id, Number(condition), scenario, [1, 1]) }

const bakery = map.boxes.find(b => b.entry)
const exterior = new T.Group()
facade(bakery,exterior,true)
const trim = exterior.children.find(obj => obj.isInstancedMesh)
function detail(name) {
  const matrix = new T.Matrix4()
  const index = trim.userData.references[name]
  if (!Number.isInteger(index)) throw Error('Detalhe ausente na fachada: ' + name)
  trim.getMatrixAt(index,matrix)
  return new T.Box3(new T.Vector3(-0.5,-0.5,-0.5),new T.Vector3(0.5,0.5,0.5)).applyMatrix4(matrix)
}
const glass = detail('janela'), pavement = detail('calcada').getSize(new T.Vector3())
record('janelaAlturaM',glass.max.y-glass.min.y,'vidro da fachada')
record('peitorilM',glass.min.y,'base do vidro')
record('calcadaM',Math.min(pavement.x,pavement.z),'malha da calçada')
const floor1 = detail('piso1').getCenter(new T.Vector3()).y
const floor2 = detail('piso2').getCenter(new T.Vector3()).y
record('andarM',floor1,'térreo até primeiro pavimento')
record('andarM',floor2-floor1,'primeiro até segundo pavimento')
record('macanetaM',detail('macaneta').getCenter(new T.Vector3()).y,'centro da maçaneta')
record('bancoM',benchSeat(map.props.find(p => p.kind === 'banco')).top,'superfície do assento')
record('balcaoM',shopCounter(bakery).top,'superfície do balcão')
record('ruaM',map.street.d,'seção transversal da rua')
const game = () => newGame({ ...freiburg, npcs: [], lostItem: undefined, atividades: [], gatilhosTrilha: [] }, map, 'A1')
const v3 = (p, y) => new T.Vector3(p.x, y, p.z)
const solidBox = ({ x, z, w, d, bottom, top }) =>
  new T.Box3(new T.Vector3(x-w/2, bottom, z-d/2), new T.Vector3(x+w/2, top, z+d/2))
const boxes = map.boxes.flatMap(buildingSolids).map(solidBox)
const occluders = cameraSolids(map).map(solidBox)

// O vão efetivo é a distância entre as faces físicas e o piso/verga.
const plane = door.center
const frontage = boxes.filter(b => b.min.z <= plane.z + 1e-5 && b.max.z >= plane.z - 1e-5)
const left = Math.max(...frontage.filter(b => b.min.y < 0.01 && b.max.x <= plane.x).map(b => b.max.x))
const right = Math.min(...frontage.filter(b => b.min.y < 0.01 && b.min.x >= plane.x).map(b => b.min.x))
const lintel = Math.min(...frontage.filter(b => b.min.x <= plane.x && b.max.x >= plane.x).map(b => b.min.y))
record('portaAlturaM', lintel, 'verga')
record('portaLarguraM', right - left, 'batentes')

// Varre os centros acessíveis à cápsula entre os batentes, com resolução de 1 mm.
let freeWidth = 0, span = 0
if (Number.isFinite(left) && Number.isFinite(right)) {
  for (let x = left + 0.0005; x < right; x += 0.001) {
    span = isBlocked(map, { x, z: plane.z }) ? 0 : span + 0.001
    freeWidth = Math.max(freeWidth, span)
  }
}
record('corredorLivreM', freeWidth, 'centro caminhável no vão')

function walkIntoObstacle() {
  const from = route.reduce((a,b) => dist(a, obstacle) < dist(b, obstacle) ? a : b)
  let pos = from, stalled = false
  for (let i = 0; i < 500; i++) {
    const next = moveToward(map, pos, obstacle, 0.025)
    if (isBlocked(map, next)) return false
    if (dist(next, pos) < 1e-9) { stalled = true; break }
    pos = next
  }
  return stalled && dist(pos, from) > 0.1 && dist(pos, obstacle) > 0.1 && isBlocked(map, obstacle)
}
check('obstaculoBloqueia', walkIntoObstacle(), 'avanço contra obstáculo')
function stoppedByJamb(x) {
  let pos = { x, z: plane.z - 1 }
  const target = { x, z: plane.z + 1 }
  for (let i = 0; i < 60; i++) pos = moveToward(map,pos,target,0.05)
  return pos.z < plane.z && pos.z > plane.z - 1 && !isBlocked(map,pos)
}
check('batentesBloqueiam',stoppedByJamb(left - 0.1) && stoppedByJamb(right + 0.1),'dois lados do vão')

// Verifica o mapa de cada cidade, incluindo orientação e mobília da calçada.
for (const [id, { map: cityMap }] of Object.entries(world.cities)) {
  for (const b of cityMap.boxes.filter(b => b.entry)) {
    const angle = sideAngle[b.entry]
    const outward = { x: Math.sin(angle), z: Math.cos(angle) }
    const edge = (b.entry === 'north' || b.entry === 'south' ? b.d : b.w) / 2
    const at = offset => ({ x: b.x + outward.x * (edge + offset), z: b.z + outward.z * (edge + offset) })
    let pos = at(1.2)
    const inside = at(-1.0)
    for (let i = 0; i < 75; i++) pos = moveToward(cityMap, pos, inside, 0.05)
    check('entradaJogavel', dist(pos, inside) < 0.01 && !isBlocked(cityMap, pos), id + ' · ' + b.name)
  }
}

// Superfícies das botas e silhueta em tela a partir dos vértices das malhas animadas.
const scratch = new T.Vector3(), mvp = new T.Matrix4()
function projectedBounds(mesh, camera) {
  const box = new T.Box3()
  const vp = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  mesh.traverse(obj => {
    if (!obj.isMesh) return
    const vertices = obj.geometry.attributes.position
    mvp.multiplyMatrices(vp, obj.matrixWorld)
    for (let i = 0; i < vertices.count; i++) box.expandByPoint(scratch.fromBufferAttribute(vertices,i).applyMatrix4(mvp))
  })
  return box
}
function visiblePoint(camera, p) {
  const ndc = p.clone().project(camera)
  if (Math.max(Math.abs(ndc.x), Math.abs(ndc.y), Math.abs(ndc.z)) > 1) return false
  const origin = camera.position, delta = p.clone().sub(origin), distance = delta.length()
  const ray = new T.Ray(origin, delta.normalize())
  return !occluders.some(b => b.containsPoint(origin) || (ray.intersectBox(b, scratch) && scratch.distanceTo(origin) < distance - 1e-5))
}
function visibleAhead(pos, heading, camera, screen) {
  const feet = v3(pos, 0).project(camera)
  const forward = new T.Vector3(pos.x + Math.sin(heading), 0, pos.z + Math.cos(heading)).project(camera)
  const dir = new T.Vector2(forward.x - feet.x, forward.y - feet.y).normalize()
  // Distância até a borda a partir do contorno, descontando a silhueta do ator.
  const center = screen.getCenter(new T.Vector3())
  function edge(minX,maxX,minY,maxY) {
    const tx = dir.x ? ((dir.x > 0 ? maxX : minX) - center.x)/dir.x : Infinity
    const ty = dir.y ? ((dir.y > 0 ? maxY : minY) - center.y)/dir.y : Infinity
    return Math.min(tx,ty)
  }
  return (edge(-1,1,-1,1) - edge(screen.min.x,screen.max.x,screen.min.y,screen.max.y)) / 2
}
const actor = person('#386d88')
const bounds = new T.Box3().setFromObject(actor.mesh,true)
record('alturaM', bounds.max.y - bounds.min.y, 'ator em repouso')
record('larguraM', bounds.max.x - bounds.min.x, 'ator em repouso')
check('atorCabeNoVao', bounds.max.y < lintel && bounds.max.x - bounds.min.x < right-left, 'corpo e arquitetura')

function circuit(width, height) {
  const scenario = width + '×' + height
  const g = game(), actor = person('#386d88'), rig = streetCamera(map), camera = rig.camera
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  let heading = Math.atan2(map.anchors.lookAt.x - route[0].x, map.anchors.lookAt.z - route[0].z)
  actor.mesh.position.set(route[0].x,0,route[0].z)
  actor.mesh.rotation.y = heading
  let previousPos = g.state.player
  let distance = 0, time = 0, hidden = 0, maxHidden = 0, support = 0
  let cameraStep = 0, cameraTurn = 0, minScreen = Infinity, maxScreen = -Infinity
  let minAhead = Infinity, minOpen = Infinity, maxOpen = -Infinity, drift = 0
  let previousCamera, previousRotation, planted = -1, plantStart
  let worstHidden = null, worstCameraStep = null
  let crossedDoor = false, completed = true, blocked = false, framed = true
  function sample(open, autoTurn) {
    const pos = g.state.player, moved = dist(pos, previousPos)
    updatePlayer(actor,rig,pos,autoTurn,dt)
    heading = actor.mesh.rotation.y
    actor.mesh.updateMatrixWorld(true)
    const screen = projectedBounds(actor.mesh,camera)
    const size = (screen.max.y - screen.min.y) / 2
    minScreen = Math.min(minScreen,size)
    maxScreen = Math.max(maxScreen,size)
    if (open) {
      framed &&= screen.min.x >= -1 && screen.max.x <= 1 && screen.min.y >= -1 && screen.max.y <= 1
      minOpen = Math.min(minOpen,size)
      maxOpen = Math.max(maxOpen,size)
      minAhead = Math.min(minAhead,visibleAhead(pos,heading,camera,screen))
    }
    const visible = actor.mesh.visible && [0.16,0.95,1.65].some(h => visiblePoint(camera,v3(pos,h)))
    hidden = visible ? 0 : hidden + dt
    if (hidden > maxHidden) {
      maxHidden = hidden
      worstHidden = { inicioS: time - hidden, fimS: time, pos, atorVisivel: actor.mesh.visible }
    }
    if (previousCamera) {
      const jump = camera.position.distanceTo(previousCamera)
      if (jump > cameraStep) {
        cameraStep = jump
        worstCameraStep = { tempoS: time, pos, de: previousCamera.toArray(), para: camera.position.toArray() }
      }
      cameraTurn = Math.max(cameraTurn,camera.quaternion.angleTo(previousRotation))
    }
    previousCamera = camera.position.clone()
    previousRotation = camera.quaternion.clone()
    const boots = actor.feet.map(foot => new T.Box3().setFromObject(foot,true))
    const index = boots[0].min.y <= boots[1].min.y ? 0 : 1
    support = Math.max(support,Math.abs(boots[index].min.y))
    const foot = boots[index].getCenter(new T.Vector3())
    if (index !== planted || !open) { planted = index; plantStart = foot }
    if (open) drift = Math.max(drift,dist(foot,plantStart))
    if (previousPos.z < plane.z && pos.z >= plane.z && pos.x > left && pos.x < right) crossedDoor = true
    blocked ||= isBlocked(map,pos)
    previousPos = pos
    distance += moved
  }
  // A câmera recupera a distância de retrato antes de medir o repouso.
  for (let i = 0; i < 60; i++) rig.follow(route[0], heading, false, dt)
  sample(true,false)
  record('alturaTela', maxOpen, scenario + ' parado')
  // Projeção em pixels CSS na partida, onde ainda há 11 m até a fachada.
  const jambPixel = x => new T.Vector3(x, 1.1, plane.z).project(camera).x * width / 2
  record('portaTelaPx', Math.abs(jambPixel(left) - jambPixel(right)), scenario + ' vão na partida')
  const ahead = v3({ x: route[0].x, z: route[0].z + 3 }, 0.02)
  check('viaAdianteVisivel', visiblePoint(camera, ahead), scenario + ' piso 3 m à frente')
  for (let i = 1; i < route.length; i++) {
    const target = route[i]
    setTarget(g,target)
    const maxFrames = Math.ceil((dist(g.state.player,target) + 3) * 3 / dt)
    for (let frame = 0; frame < maxFrames && g.state.target; frame++) {
      step(g,dt)
      time += dt
      sample(i === 1 && g.state.player.z < plane.z - 4, !!g.state.target)
    }
    if (dist(g.state.player,target) > 0.15) { completed = false; break }
  }
  check('corpoInteiroEmQuadro',framed,scenario + ' reta')
  record('alturaTela', minOpen, scenario + ' reta, mínimo')
  record('alturaTela', maxOpen, scenario + ' reta, máximo')
  record('margemFrente', minAhead, scenario + ' reta')
  record('invisivelS',maxHidden,scenario)
  record('passoCameraM',cameraStep,scenario)
  record('giroCameraRad',cameraTurn,scenario)
  record('apoioM',support,scenario)
  record('deslizamentoPeM',drift,scenario + ' apoio contínuo, trecho reto')
  record('velocidadeMps',distance / time,scenario + ' clique')
  check('distanciaDoCircuito', Math.abs(distance - pathLength(route)) <= 0.15 * (route.length - 1) * 2, scenario)
  check('percursoCompleto',completed && crossedDoor && !blocked,scenario)
  return { viewport: scenario, distanciaM: distance, tempoS: time, alturaTelaMin: minScreen,
    alturaTelaMax: maxScreen, deslocamentoPeApoiadoM: drift, piorTrechoInvisivel: worstHidden, maiorPassoCamera: worstCameraStep }
}
const keyboard = game()
const start = keyboard.state.player
const ten = {x:start.x,z:start.z+10}
let keyboardTime = 0
while (keyboard.state.player.z < ten.z && keyboardTime < 15) {
  nudge(keyboard,{x:0,z:1},dt)
  keyboardTime += dt
}
record('velocidadeMps',dist(start,keyboard.state.player)/keyboardTime,'teclado, reta de 10 m')
record('erroPercursoM',dist(keyboard.state.player,ten),'teclado, reta de 10 m')
const keyboardDistance = dist(start,keyboard.state.player)

// Período observado entre máximos sucessivos da bota em relação ao quadril.
const gait = person('#386d88'), footCenters = [], peaks = []
let walked = 0
for (let frame = 0; frame < 180; frame++) {
  const before = keyboard.state.player
  nudge(keyboard,{x:0,z:-1},dt)
  const delta = dist(before,keyboard.state.player)
  walked += delta
  gait.stride(delta,dt)
  gait.mesh.updateMatrixWorld(true)
  const z = gait.feet[0].getWorldPosition(new T.Vector3()).z
  const [a,b] = footCenters.slice(-2)
  if (a && frame > 30 && b.z >= z && b.z > a.z) peaks.push(b.at)
  footCenters.push({z,at:walked})
}
const periods = peaks.slice(1).map((peak,i) => peak - peaks[i])
record('cicloM',periods.reduce((a,b) => a+b,0)/periods.length,'bota, de um máximo ao seguinte')

// Arraste manual completo, isolando a órbita contínua das curvas do percurso.
function orbitTest(width,height) {
  const rig = streetCamera(map), pos = map.anchors.start
  rig.camera.aspect = width/height
  rig.camera.updateProjectionMatrix()
  for (let i = 0; i < 60; i++) rig.follow(pos,0,false,dt)
  let last = rig.camera.quaternion.clone(), lastPos = rig.camera.position.clone()
  let rotation = 0, travel = 0, hidden = 0, maxHidden = 0
  const initial = rig.camera.position.clone()
  let excursion = 0
  for (let frame = 0; frame < 180; frame++) {
    rig.orbit(2*Math.PI / (180 * escala.camera.ganhoArrasteX),0)
    const shown = rig.follow(pos,0,false,dt) && visiblePoint(rig.camera,v3(pos,1))
    hidden = shown ? 0 : hidden + dt
    maxHidden = Math.max(maxHidden,hidden)
    rotation = Math.max(rotation,last.angleTo(rig.camera.quaternion))
    travel = Math.max(travel,lastPos.distanceTo(rig.camera.position))
    excursion = Math.max(excursion,initial.distanceTo(rig.camera.position))
    last.copy(rig.camera.quaternion)
    lastPos.copy(rig.camera.position)
  }
  for (let i = 0; i < 45; i++) rig.follow(pos,0,false,dt)
  const scenario = width+'×'+height+' órbita manual'
  check('orbitaResponde',excursion > 1 && initial.distanceTo(rig.camera.position) < 0.2,scenario)
  record('passoCameraM',travel,scenario)
  record('giroCameraRad',rotation,scenario)
  record('invisivelS',maxHidden,scenario)
}
orbitTest(1280,720)
orbitTest(390,844)
const circuits = [circuit(1280,720), circuit(390,844)]
const ok = metrics.every(m => m.ok)
const actorHeight = bounds.max.y - bounds.min.y
const ratios = { alturaPortaPorAdulto: lintel / actorHeight, larguraPortaPorCorpo: (right-left) / (bounds.max.x-bounds.min.x),
  alturaAndarPorAdulto: (floor2-floor1) / actorHeight }
const limitations = [
  'Oclusão geométrica testa três pontos do corpo contra volumes sólidos a 30 Hz. A copa é aproximada por um volume.',
  'Tamanho e espaço livre são projeções de câmera. Contraste, beleza, compreensão e FPS em aparelho físico exigem avaliação visual.',
]
const report = {ok, unidade:'metro', passoS:dt, limitacoes:limitations, proporcoes:ratios, reta:{ distanciaM:keyboardDistance,tempoS:keyboardTime }, circuits, metrics}
if (args.includes('--json')) console.log(JSON.stringify(report,null,2))
else {
  console.log('Calibração 3D • metros, segundos e frações da tela • 30 Hz')
  console.log('Reta no teclado • ' + keyboardDistance.toFixed(3) + ' m em ' + keyboardTime.toFixed(2) + ' s • porta/adulto ' + ratios.alturaPortaPorAdulto.toFixed(2) + '× em altura')
  for (const c of circuits) console.log(c.viewport + ' • circuito ' + c.distanciaM.toFixed(2) + ' m em ' + c.tempoS.toFixed(2) + ' s • deslocamento do pé apoiado ' + c.deslocamentoPeApoiadoM.toFixed(3) + ' m')
  for (const note of limitations) console.log(note)
  for (const m of metrics) console.log((m.ok?'OK   ':'FALHA') + ' ' + m.id + ' (' + m.scenario + ') ' + m.value.toFixed(4) + ' [' + m.limits.join(', ') + ']')
}
process.exitCode = ok ? 0 : 1
