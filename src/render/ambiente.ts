// Céu, luz, sombra, oclusão de ambiente, chão e água: peças prontas e livres, ajustadas à
// Art Bible (fim de tarde quente, sombra macia, AO forte nos cantos). Nada inventado do zero:
// - Sky (three.js, MIT) → céu e, via PMREM, a luz ambiente que reflete na água e nos materiais
// - N8AO (n8ao, ISC) → oclusão de ambiente em tela, meia resolução no celular
// - normal maps de água do repositório do three.js (MIT), em public/texturas/agua_normal*.jpg
// - chão pintado do acervo do jogo (public/texturas/chao_paralelepipedo.jpg) ou o da cidade (MapData.ambiente.chao)
// Cada cidade pode trazer céu, luz e chão próprios em `MapData.ambiente`; sem isso, o padrão abaixo.
// Registro e licenças: vault specs/ambiente-render.md e public/texturas/CREDITOS.md.
import * as THREE from 'three'
import { Sky } from 'three/examples/jsm/objects/Sky.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { horaAtual, luzDaHora, type AmbienteLuz, type Luz } from '../core/luz.ts'
import type { AmbienteMapa } from '../core/map.ts'
import { N8AOPass } from 'n8ao'
import { perfilLeve } from './gpu.ts'

const BASE = import.meta.env.BASE_URL + 'texturas/'
const carregador = new THREE.TextureLoader()

/** Sol de três quartos a ~30° de elevação, vindo do sudoeste (Art Bible §4). */
export const SOL = { elevacaoGraus: 30, azimuteGraus: 225, cor: '#ffd9a0' }

function direcaoSol() {
  const phi = THREE.MathUtils.degToRad(90 - SOL.elevacaoGraus)
  const theta = THREE.MathUtils.degToRad(SOL.azimuteGraus)
  return new THREE.Vector3().setFromSphericalCoords(1, phi, theta)
}

/** Ambiente padrão (o de sempre): vale para toda cidade sem `MapData.ambiente`. */
export const AMBIENTE_PADRAO = {
  ceu: { turbidity: 6, rayleigh: 1.6, mieCoefficient: 0.006, mieDirectionalG: 0.82, fundoDia: '#b8d4dc', fundoNoite: '#1d2c4e', intensidadeAmbiente: 0.3 },
  ao: { cor: '#3b2e40', intensidade: 2.4 },
  chao: 'chao_paralelepipedo.jpg',
}

/** Resolve o ambiente da cidade sobre o padrão (puro: os testes inspecionam sem WebGL). */
export function resolverAmbiente(ambiente?: AmbienteMapa) {
  const c = ambiente?.ceu ?? {}, p = AMBIENTE_PADRAO.ceu
  return {
    ceu: {
      turbidity: c.turbidity ?? p.turbidity, rayleigh: c.rayleigh ?? p.rayleigh,
      mieCoefficient: c.mieCoefficient ?? p.mieCoefficient, mieDirectionalG: c.mieDirectionalG ?? p.mieDirectionalG,
      fundoDia: c.fundoDia ?? p.fundoDia, fundoNoite: c.fundoNoite ?? p.fundoNoite,
      intensidadeAmbiente: c.intensidadeAmbiente ?? p.intensidadeAmbiente,
    },
    luz: ambiente?.luz as AmbienteLuz | undefined,
    ao: { cor: ambiente?.luz?.corAO ?? AMBIENTE_PADRAO.ao.cor, intensidade: ambiente?.luz?.intensidadeAO ?? AMBIENTE_PADRAO.ao.intensidade },
    chao: urlChao(ambiente?.chao),
  }
}

/** URL da textura de chão: `chao` com ou sem barra inicial, relativo a public/texturas/. */
export function urlChao(chao?: string) {
  return BASE + (chao?.replace(/^\/+/, '').replace(/^texturas\//, '') || AMBIENTE_PADRAO.chao)
}

export function montarAmbiente(renderer: THREE.WebGLRenderer, scene: THREE.Scene, rua: THREE.Object3D, camera: THREE.Camera, nevoa?: THREE.FogExp2, fundo?: THREE.Color, ambiente?: AmbienteMapa) {
  const cfg = resolverAmbiente(ambiente)
  const perfil = cfg.luz
  // valores iniciais = a luz das 15h (a da Art Bible) com o perfil da cidade; tempo() refaz pela hora.
  // Tudo sai de luzDaHora(15): nenhum valor da hora duplicado aqui (divergiria silenciosamente se as chaves mudassem).
  const l15 = luzDaHora(15, perfil)
  renderer.shadowMap.type = THREE.PCFShadowMap // PCF com raio (o PCFSoft saiu do three r18x)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = l15.exposicao
  renderer.info.autoReset = false // contamos o quadro inteiro (sombra + AO + passes) para a trava de desempenho

  // céu físico quente de fim de tarde
  const sky = new Sky()
  sky.name = 'sky'
  sky.scale.setScalar(4000)
  const u = sky.material.uniforms
  u.turbidity.value = cfg.ceu.turbidity; u.rayleigh.value = cfg.ceu.rayleigh
  u.mieCoefficient.value = cfg.ceu.mieCoefficient; u.mieDirectionalG.value = cfg.ceu.mieDirectionalG
  const dir = direcaoSol()
  u.sunPosition.value.copy(dir)
  rua.add(sky)
  // o mesmo céu vira luz ambiente/reflexo (uma vez, barato)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const cenaCeu = new THREE.Scene(); const ceu2 = new Sky(); ceu2.name = 'sky-ibl'; ceu2.scale.setScalar(4000)
  ceu2.material.uniforms.sunPosition.value.copy(dir)
  for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG'] as const) ceu2.material.uniforms[k].value = u[k].value
  cenaCeu.add(ceu2)
  scene.environment = pmrem.fromScene(cenaCeu as unknown as THREE.Scene, 0.02).texture
  scene.environmentIntensity = cfg.ceu.intensidadeAmbiente

  const hemi = new THREE.HemisphereLight(l15.ceuHemi, l15.chaoHemi, l15.intensidadeHemi)
  hemi.name = 'hemi'
  rua.add(hemi)
  const sun = new THREE.DirectionalLight(l15.corSol, l15.intensidadeSol)
  sun.name = 'sun'
  if (fundo) fundo.set(cfg.ceu.fundoDia)
  if (nevoa && perfil) { nevoa.color.set(l15.corNevoa); nevoa.density = l15.densidadeNevoa }
  // perfil leve (celular, gpu.ts): sem mapa de sombra; a sombra de contato sob cada personagem continua
  const celular = perfilLeve()
  sun.castShadow = !celular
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
  const ouvintesLuz: ((l: Luz) => void)[] = []
  function aplicarLuz(l: Luz) {
    for (const f of ouvintesLuz) f(l)
    const sol = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - l.elevacao), THREE.MathUtils.degToRad(l.azimute))
    u.sunPosition.value.copy(sol)
    // sol abaixo do horizonte: o Sky físico fica preto; a noite vira um azul pintado com a névoa por cima
    sky.visible = l.elevacao > 0.5
    if (fundo) fundo.set(l.elevacao > 0.5 ? cfg.ceu.fundoDia : cfg.ceu.fundoNoite)
    // de noite quem projeta sombra é a lua (fria e fraca); de dia, o sol
    dir.copy(l.elevacao > 1 ? sol : lua)
    sun.color.set(l.corSol); sun.intensity = l.intensidadeSol
    hemi.color.set(l.ceuHemi); hemi.groundColor.set(l.chaoHemi); hemi.intensity = l.intensidadeHemi
    renderer.toneMappingExposure = l.exposicao
    if (nevoa) { nevoa.color.set(l.corNevoa); nevoa.density = l.densidadeNevoa }
    for (const m of lampioes) m.emissiveIntensity = 0.6 + 3.4 * l.noite
    bloom.strength = 0.12 + 0.55 * l.noite
    // nuvens tomam a cor da hora (dourada no fim da tarde, azul-acinzentada à noite); poeira só com sol
    matNuvem.color.set(l.noite > 0.6 ? '#4a5878' : l.corSol).lerp(new THREE.Color('#ffffff'), 0.55 * (1 - l.noite))
    matNuvem.opacity = 0.55 + 0.35 * (1 - l.noite)
    poeira.visible = l.elevacao > 2
    scene.environmentIntensity = cfg.ceu.intensidadeAmbiente * (1 - 0.7 * l.noite)
    // luz ambiente refeita só quando o sol anda o bastante (PMREM custa)
    if (Math.abs(l.elevacao - ultimaElevacaoIBL) > 2) {
      ultimaElevacaoIBL = l.elevacao
      ceu2.material.uniforms.sunPosition.value.copy(sol)
      const novo = pmrem.fromScene(cenaCeu as unknown as THREE.Scene, 0.02).texture
      scene.environment = novo
      envAtual?.dispose(); envAtual = novo
    }
  }
  // ── nuvens pintadas passando (anel alto e distante, sem névoa) e poeira no sol perto do jogador ──
  const nuvens = new THREE.Group(); nuvens.name = 'nuvens'; rua.add(nuvens)
  const texNuvem = texturaNuvem()
  const matNuvem = new THREE.MeshBasicMaterial({ map: texNuvem, transparent: true, depthWrite: false, fog: false, opacity: 0.9 })
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (i % 3) * 0.2, r = 230 + (i * 37) % 90, tam = 70 + (i * 29) % 60
    const n = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam * 0.45), matNuvem)
    n.position.set(Math.cos(a) * r, 70 + (i * 13) % 45, Math.sin(a) * r)
    n.userData.angulo = a; n.userData.raio = r
    nuvens.add(n)
  }
  const poeira = (() => {
    const N = 160, pos = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 16; pos[i * 3 + 1] = Math.random() * 4 + 0.3; pos[i * 3 + 2] = (Math.random() - 0.5) * 16 }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#fff0cf', size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }))
    pts.name = 'poeira-no-sol'; pts.frustumCulled = false; rua.add(pts)
    return pts
  })()
  let relogioHora = -1
  const busca = typeof location !== 'undefined' ? location.search : ''

  // oclusão de ambiente desligada no perfil leve (celular) ou com ?semao
  const semAO = celular || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('semao'))
  // oclusão de ambiente: cantos, pés de parede, debaixo de toldos e personagens
  const composer = new EffectComposer(renderer)
  const ao = new N8AOPass(scene, camera, 1, 1)
  ao.configuration.aoRadius = 2.2
  ao.configuration.distanceFalloff = 1.2
  ao.configuration.intensity = cfg.ao.intensidade
  ao.configuration.color = new THREE.Color(cfg.ao.cor)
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
    resize(w: number, h: number) { if (semAO) return; composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h) }, // sem AO: o composer nem é usado, não aloca alvos
    /** Para a medição: tamanho real do alvo e passes em uso. */
    info() { return { largura: composer.readBuffer.width, altura: composer.readBuffer.height, passes: composer.passes.map(p => p.constructor.name), desenhos: renderer.info.render.calls, triangulos: renderer.info.render.triangles } },
    // ?semao desliga a oclusão (aparelho fraco ou comparação)
    render() { renderer.info.reset(); if (semAO) renderer.render(scene, camera); else composer.render() },
    /** Nuvens e poeira: chamado a cada quadro com o jogador. */
    animar(dt: number, alvo: THREE.Vector3, cam: THREE.Camera) {
      for (const n of nuvens.children) {
        n.userData.angulo += dt * 0.004
        n.position.x = alvo.x + Math.cos(n.userData.angulo) * n.userData.raio
        n.position.z = alvo.z + Math.sin(n.userData.angulo) * n.userData.raio
        n.lookAt(cam.position.x, n.position.y, cam.position.z)
      }
      poeira.position.set(alvo.x, 0, alvo.z)
      const p = poeira.geometry.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) + dt * 0.08
        if (y > 4.3) y = 0.3
        p.setXYZ(i, p.getX(i) + Math.sin(y * 3 + i) * dt * 0.05, y, p.getZ(i))
      }
      p.needsUpdate = true
    },
    /** Quem mais muda com a hora (horizonte, estrelas); reaplica a luz já no próximo quadro. */
    aoMudarLuz(f: (l: Luz) => void) { ouvintesLuz.push(f); relogioHora = -1 },
    /** Lampiões e luzes que acendem à noite (material emissivo). */
    registrarLampiao(m: THREE.MeshStandardMaterial) { if (!lampioes.includes(m)) lampioes.push(m) },
    /** Chamado a cada quadro com o relógio do mundo (core/tempo.ts); a luz só muda quando o minuto muda. */
    tempo(agora = Date.now()) {
      const h = horaAtual(agora, busca)
      if (Math.abs(h - relogioHora) < 1 / 60) return
      relogioHora = h
      aplicarLuz(luzDaHora(h, perfil))
    },
    /** Libera o que NÃO está no grafo da cena (composer, passes, PMREM, céu de IBL): sem isto, cada
     * troca de cidade em página (#595) deixa alvos de render e texturas presos na GPU (90→125→170). */
    dispose() {
      for (const p of composer.passes) (p as { dispose?: () => void }).dispose?.()
      composer.dispose()
      pmrem.dispose()
      ceu2.geometry.dispose()
      ;(ceu2.material as THREE.Material).dispose()
      envAtual?.dispose()
    },
  }
}

/** Chão da cidade (`MapData.ambiente.chao`) ou o paralelepípedo pintado do acervo (cada pedra ~25 cm). */
export function texturaChao(renderer: THREE.WebGLRenderer, largura: number, profundidade: number, chao?: string) {
  const t = carregador.load(urlChao(chao))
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

/** Nuvem pintada: bolhas macias num canvas (sem foto), branca com base levemente sombreada. */
function texturaNuvem() {
  if (typeof document === 'undefined') return new THREE.Texture()
  const c = document.createElement('canvas'); c.width = 256; c.height = 128
  const g = c.getContext('2d')!
  let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 22; i++) {
    const x = 40 + rnd() * 176, y = 50 + rnd() * 40, r = 18 + rnd() * 34
    const grad = g.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r)
    grad.addColorStop(0, 'rgba(255,255,255,0.95)'); grad.addColorStop(0.6, 'rgba(236,236,244,0.6)'); grad.addColorStop(1, 'rgba(220,222,235,0)')
    g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return t
}
