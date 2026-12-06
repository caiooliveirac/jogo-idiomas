// Céu, luz, sombra, oclusão de ambiente, chão e água: peças prontas e livres, ajustadas à
// Art Bible (fim de tarde quente, sombra macia, AO forte nos cantos). Nada inventado do zero:
// - Sky (three.js, MIT) → céu e, via PMREM, a luz ambiente que reflete na água e nos materiais
// - N8AO (n8ao, ISC) → oclusão de ambiente em tela, meia resolução no celular
// - normal maps de água do repositório do three.js (MIT), em public/texturas/agua_normal*.jpg
// - chão pintado do acervo do jogo (public/texturas/chao_paralelepipedo.jpg)
// Registro e licenças: vault specs/ambiente-render.md e public/texturas/CREDITOS.md.
import * as THREE from 'three'
import { Sky } from 'three/examples/jsm/objects/Sky.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { horaAtual, luzDaHora, type Luz } from '../core/luz.ts'
import { N8AOPass } from 'n8ao'

const BASE = import.meta.env.BASE_URL + 'texturas/'
const carregador = new THREE.TextureLoader()

/** Sol de três quartos a ~30° de elevação, vindo do sudoeste (Art Bible §4). */
export const SOL = { elevacaoGraus: 30, azimuteGraus: 225, cor: '#ffd9a0' }

function direcaoSol() {
  const phi = THREE.MathUtils.degToRad(90 - SOL.elevacaoGraus)
  const theta = THREE.MathUtils.degToRad(SOL.azimuteGraus)
  return new THREE.Vector3().setFromSphericalCoords(1, phi, theta)
}

export function montarAmbiente(renderer: THREE.WebGLRenderer, scene: THREE.Scene, rua: THREE.Object3D, camera: THREE.Camera, nevoa?: THREE.FogExp2, fundo?: THREE.Color) {
  renderer.shadowMap.type = THREE.PCFShadowMap // PCF com raio (o PCFSoft saiu do three r18x)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.88

  // céu físico quente de fim de tarde
  const sky = new Sky()
  sky.scale.setScalar(4000)
  const u = sky.material.uniforms
  u.turbidity.value = 6; u.rayleigh.value = 1.6; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.82
  const dir = direcaoSol()
  u.sunPosition.value.copy(dir)
  rua.add(sky)
  // o mesmo céu vira luz ambiente/reflexo (uma vez, barato)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const cenaCeu = new THREE.Scene(); const ceu2 = new Sky(); ceu2.scale.setScalar(4000)
  ceu2.material.uniforms.sunPosition.value.copy(dir)
  for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG'] as const) ceu2.material.uniforms[k].value = u[k].value
  cenaCeu.add(ceu2)
  scene.environment = pmrem.fromScene(cenaCeu as unknown as THREE.Scene, 0.02).texture
  scene.environmentIntensity = 0.3

  const hemi = new THREE.HemisphereLight('#bfd8e8', '#8a6a50', 0.55)
  rua.add(hemi)
  const sun = new THREE.DirectionalLight(SOL.cor, 2.3)
  sun.castShadow = true
  const celular = Math.min(window.innerWidth, window.innerHeight) < 700
  sun.shadow.mapSize.set(celular ? 2048 : 4096, celular ? 2048 : 4096)
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 200 })
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3
  rua.add(sun); rua.add(sun.target)
  /** A sombra acompanha o jogador (a cidade ficou grande demais para uma sombra fixa). */
  const seguirSol = (alvo: THREE.Vector3) => {
    sun.target.position.copy(alvo)
    sun.position.copy(alvo).addScaledVector(dir, 90)
  }

  // ── hora do dia (core/luz.ts): sol/lua, céu, névoa discreta, exposição e lampiões ──
  const lampioes: THREE.MeshStandardMaterial[] = []
  let ultimaElevacaoIBL = Infinity, envAtual: THREE.Texture | null = scene.environment
  const lua = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(55), THREE.MathUtils.degToRad(140))
  function aplicarLuz(l: Luz) {
    const sol = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - l.elevacao), THREE.MathUtils.degToRad(l.azimute))
    u.sunPosition.value.copy(sol)
    // sol abaixo do horizonte: o Sky físico fica preto; a noite vira um azul pintado com a névoa por cima
    sky.visible = l.elevacao > 0.5
    if (fundo) fundo.set(l.elevacao > 0.5 ? '#b8d4dc' : '#1d2c4e')
    // de noite quem projeta sombra é a lua (fria e fraca); de dia, o sol
    dir.copy(l.elevacao > 1 ? sol : lua)
    sun.color.set(l.corSol); sun.intensity = l.intensidadeSol
    hemi.color.set(l.ceuHemi); hemi.groundColor.set(l.chaoHemi); hemi.intensity = l.intensidadeHemi
    renderer.toneMappingExposure = l.exposicao
    if (nevoa) { nevoa.color.set(l.corNevoa); nevoa.density = l.densidadeNevoa }
    for (const m of lampioes) m.emissiveIntensity = 0.6 + 3.4 * l.noite
    bloom.strength = 0.12 + 0.55 * l.noite
    scene.environmentIntensity = 0.3 * (1 - 0.7 * l.noite)
    // luz ambiente refeita só quando o sol anda o bastante (PMREM custa)
    if (Math.abs(l.elevacao - ultimaElevacaoIBL) > 2) {
      ultimaElevacaoIBL = l.elevacao
      ceu2.material.uniforms.sunPosition.value.copy(sol)
      const novo = pmrem.fromScene(cenaCeu as unknown as THREE.Scene, 0.02).texture
      scene.environment = novo
      envAtual?.dispose(); envAtual = novo
    }
  }
  let relogioHora = -1
  const busca = typeof location !== 'undefined' ? location.search : ''

  const semAO = typeof location !== 'undefined' && new URLSearchParams(location.search).has('semao')
  // oclusão de ambiente: cantos, pés de parede, debaixo de toldos e personagens
  const composer = new EffectComposer(renderer)
  const ao = new N8AOPass(scene, camera, 1, 1)
  ao.configuration.aoRadius = 2.2
  ao.configuration.distanceFalloff = 1.2
  ao.configuration.intensity = 2.4
  ao.configuration.color = new THREE.Color('#3b2e40')
  ao.configuration.gammaCorrection = false // quem converte para sRGB é o OutputPass (senão clareia tudo)
  ao.setQualityMode(celular ? 'Performance' : 'Medium')
  if (celular) ao.configuration.halfRes = true
  composer.addPass(ao)
  // brilho suave só no que é muito claro (lampiões, reflexo do sol na água) — Art Bible §4
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.12, 0.4, 1.6) // só o que passa de 1,6 em HDR (céu não entra)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  // O N8AO desenha a cena num alvo sem MSAA: sem isso as bordas serrilham (Caio, 06/12). SMAA (three, MIT)
  // devolve a suavização; o composer já trabalha na resolução real (CSS × pixel ratio do aparelho).
  composer.addPass(new SMAAPass())

  return {
    seguirSol,
    // só o composer: ele repassa a cada passe o tamanho × pixel ratio. Chamar ao.setSize(w, h) aqui
    // derrubava a oclusão e a imagem inteira para a resolução CSS (o borrão/serrilhado de 06/12).
    resize(w: number, h: number) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h) },
    /** Para a medição: tamanho real do alvo e passes em uso. */
    info() { return { largura: composer.readBuffer.width, altura: composer.readBuffer.height, passes: composer.passes.map(p => p.constructor.name) } },
    // ?semao desliga a oclusão (aparelho fraco ou comparação)
    render() { if (semAO) renderer.render(scene, camera); else composer.render() },
    /** Lampiões e luzes que acendem à noite (material emissivo). */
    registrarLampiao(m: THREE.MeshStandardMaterial) { if (!lampioes.includes(m)) lampioes.push(m) },
    /** Chamado a cada quadro; a luz só muda quando o minuto do relógio muda. */
    tempo() {
      const h = horaAtual(Date.now(), busca)
      if (Math.abs(h - relogioHora) < 1 / 60) return
      relogioHora = h
      aplicarLuz(luzDaHora(h))
    },
  }
}

/** Chão pintado de paralelepípedo do acervo (cada pedra ~25 cm). */
export function texturaChao(renderer: THREE.WebGLRenderer, largura: number, profundidade: number) {
  const t = carregador.load(BASE + 'chao_paralelepipedo.jpg')
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  t.repeat.set(largura / 2.4, profundidade / 2.4)
  return t
}

/** Água que corre: duas normal maps cruzando, reflexo do céu e transparência sobre o leito. */
export function materialAgua(rapida: boolean) {
  const n1 = carregador.load(BASE + 'agua_normal1.jpg'), n2 = carregador.load(BASE + 'agua_normal2.jpg')
  for (const n of [n1, n2]) { n.wrapS = n.wrapT = THREE.RepeatWrapping }
  const m = new THREE.MeshPhysicalMaterial({
    color: '#6fa6b8', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.72,
    normalMap: n1, normalScale: new THREE.Vector2(0.55, 0.55), clearcoat: 1, clearcoatRoughness: 0.08,
    clearcoatNormalMap: n2, clearcoatNormalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.4,
  })
  m.userData.velocidade = rapida ? 0.9 : 0.12
  return m
}

/** Anda a correnteza: chamada a cada quadro com os materiais de água. */
export function correnteza(materiais: THREE.MeshPhysicalMaterial[], dt: number) {
  for (const m of materiais) {
    const v = (m.userData.velocidade as number) * dt
    if (m.normalMap) { m.normalMap.offset.x -= v * 0.5; m.normalMap.offset.y += v * 0.07 }
    if (m.clearcoatNormalMap) { m.clearcoatNormalMap.offset.x -= v * 0.33; m.clearcoatNormalMap.offset.y -= v * 0.05 }
  }
}
