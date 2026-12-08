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
import { resolverUrlTextura, selecionarPerfilAssets } from './perfis-bridge.ts'
import { criarErroAborto, ehErroAborto } from './descarte.ts'

const BASE = import.meta.env.BASE_URL + 'texturas/'
const carregador = new THREE.TextureLoader()

const NOMES_TEXTURAS_AGUA = ['agua_normal1.jpg', 'agua_normal2.jpg'] as const

/** Normal maps compartilhadas pela água de todas as cidades. */
export const TEXTURAS_AGUA = [BASE + NOMES_TEXTURAS_AGUA[0], BASE + NOMES_TEXTURAS_AGUA[1]] as const

/** Resolve as URLs das normal maps de água conforme o perfil de ativos ativo (pré-pedido). */
export function urlsTexturasAgua(): [string, string] {
  const perfil = selecionarPerfilAssets()
  const base = import.meta.env.BASE_URL
  return [
    resolverUrlTextura(NOMES_TEXTURAS_AGUA[0], { perfil, base }),
    resolverUrlTextura(NOMES_TEXTURAS_AGUA[1], { perfil, base }),
  ]
}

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

/** URL da textura de chão: `chao` com ou sem barra inicial, resolvido pelo perfil de ativos (pré-pedido). */
export function urlChao(chao?: string) {
  const nome = chao?.replace(/^\/+/, '').replace(/^texturas\//, '') || AMBIENTE_PADRAO.chao
  return resolverUrlTextura(nome, { perfil: selecionarPerfilAssets(), base: import.meta.env.BASE_URL })
}

/** Campos internos descartáveis do N8AOPass (a biblioteca n8ao 2.x não expõe `.dispose()`). */
const CAMPOS_N8AO = [
  'beautyRenderTarget', 'writeTargetInternal', 'readTargetInternal', 'outputTargetInternal', 'accumulationRenderTarget',
  'depthDownsampleTarget', 'transparencyRenderTargetDWFalse', 'transparencyRenderTargetDWTrue',
  'depthTexture', 'depthMipAtlas', 'copyQuad', 'accumulationQuad', 'depthDownsampleQuad',
  'depthCopyPass', 'effectShaderQuad', 'poissonBlurQuad', 'effectCompositerQuad', 'effectCompisterQuad',
  'bluenoise', 'standardDenoiseMaterial', 'neuralDenoiseMaterial', 'standardCompositerMaterial',
  'neuralCompositerMaterial',
] as const

function descartarPasse(passe: unknown): void {
  if (!passe || typeof passe !== 'object') return
  const obj = passe as Record<string, unknown>
  if (typeof obj.dispose === 'function') (obj.dispose as () => void)()
  for (const campo of CAMPOS_N8AO) {
    const val = obj[campo] as { dispose?: () => void; depthTexture?: { dispose?: () => void } | null } | null | undefined
    if (val?.depthTexture && typeof val.depthTexture.dispose === 'function') val.depthTexture.dispose()
    if (val && typeof val.dispose === 'function') val.dispose()
  }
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
  let envTargetAtual: { texture: THREE.Texture; dispose?: () => void } | null = pmrem.fromScene(cenaCeu as unknown as THREE.Scene, 0.02)
  scene.environment = envTargetAtual.texture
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
  let descartado = false
  /** A sombra acompanha o jogador (a cidade ficou grande demais para uma sombra fixa). */
  const seguirSol = (alvo: THREE.Vector3) => {
    if (descartado) return
    sun.target.position.copy(alvo)
    sun.position.copy(alvo).addScaledVector(dir, 90)
  }

  // ── hora do dia (core/luz.ts): sol/lua, céu, névoa discreta, exposição e lampiões ──
  const lampioes: THREE.MeshStandardMaterial[] = []
  let ultimaElevacaoIBL = Infinity, envAtual: THREE.Texture | null = scene.environment
  const lua = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(55), THREE.MathUtils.degToRad(140))
  const ouvintesLuz: ((l: Luz) => void)[] = []
  function aplicarLuz(l: Luz) {
    if (descartado) return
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
      const novoTarget = pmrem.fromScene(cenaCeu as unknown as THREE.Scene, 0.02)
      scene.environment = novoTarget.texture
      envTargetAtual?.dispose?.()
      envAtual?.dispose?.()
      envTargetAtual = novoTarget
      envAtual = novoTarget.texture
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
  const outputPass = new OutputPass()
  composer.addPass(outputPass)
  // O N8AO desenha a cena num alvo sem MSAA: sem isso as bordas serrilham (Caio, 06/12). SMAA (three, MIT)
  // devolve a suavização; o composer já trabalha na resolução real (CSS × pixel ratio do aparelho).
  const smaaPass = new SMAAPass()
  composer.addPass(smaaPass)

  return {
    seguirSol,
    // só o composer: ele repassa a cada passe o tamanho × pixel ratio. Chamar ao.setSize(w, h) aqui
    // derrubava a oclusão e a imagem inteira para a resolução CSS (o borrão/serrilhado de 06/12).
    resize(w: number, h: number) { if (descartado || semAO) return; composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h) }, // sem AO: o composer nem é usado, não aloca alvos
    /** Para a medição: tamanho real do alvo e passes em uso. */
    info() { return { largura: composer.readBuffer.width, altura: composer.readBuffer.height, passes: composer.passes.map(p => p.constructor.name), desenhos: renderer.info.render.calls, triangulos: renderer.info.render.triangles } },
    // ?semao desliga a oclusão (aparelho fraco ou comparação)
    render() { if (descartado) return; renderer.info.reset(); if (semAO) renderer.render(scene, camera); else composer.render() },
    /** Nuvens e poeira: chamado a cada quadro com o jogador. */
    animar(dt: number, alvo: THREE.Vector3, cam: THREE.Camera) {
      if (descartado) return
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
    aoMudarLuz(f: (l: Luz) => void) { if (descartado) return; ouvintesLuz.push(f); relogioHora = -1 },
    /** Lampiões e luzes que acendem à noite (material emissivo). */
    registrarLampiao(m: THREE.MeshStandardMaterial) { if (!descartado && !lampioes.includes(m)) lampioes.push(m) },
    /** Chamado a cada quadro com o relógio do mundo (core/tempo.ts); a luz só muda quando o minuto muda. */
    tempo(agora = Date.now()) {
      if (descartado) return
      const h = horaAtual(agora, busca)
      if (Math.abs(h - relogioHora) < 1 / 60) return
      relogioHora = h
      aplicarLuz(luzDaHora(h, perfil))
    },
    /** Libera EffectComposer, todos os passes (N8AO, Bloom, Output, SMAA), PMREM, IBL, Sky, nuvens, poeira e shadow map.
     * Sem isto, cada troca de cidade em página (#595) deixa alvos de render e texturas presos na GPU (90→125→170). */
    dispose() {
      if (descartado) return
      descartado = true
      for (const passe of new Set<unknown>([...composer.passes, ao, bloom, outputPass, smaaPass])) {
        descartarPasse(passe)
      }
      ;(composer as { dispose?: () => void }).dispose?.()
      composer.passes.length = 0

      if (scene.environment === envAtual) scene.environment = null
      envTargetAtual?.dispose?.()
      envAtual?.dispose?.()
      envTargetAtual = null
      envAtual = null
      ;(pmrem as { dispose?: () => void }).dispose?.()

      sky.removeFromParent()
      sky.geometry?.dispose?.()
      ;(sky.material as THREE.Material | undefined)?.dispose?.()
      ceu2.removeFromParent()
      ceu2.geometry?.dispose?.()
      ;(ceu2.material as THREE.Material | undefined)?.dispose?.()

      for (const n of nuvens.children) (n as THREE.Mesh).geometry?.dispose?.()
      nuvens.clear()
      nuvens.removeFromParent()
      texNuvem.dispose?.()
      matNuvem.dispose?.()

      poeira.removeFromParent()
      poeira.geometry?.dispose?.()
      ;(poeira.material as THREE.Material | undefined)?.dispose?.()

      sun.shadow?.map?.dispose?.()
      if (sun.shadow) sun.shadow.map = null
      ;(sun.shadow as { mapPass?: { dispose?: () => void } | null } | undefined)?.mapPass?.dispose?.()
      ;(sun as { dispose?: () => void }).dispose?.()
      ;(hemi as { dispose?: () => void }).dispose?.()
      sun.removeFromParent()
      sun.target.removeFromParent()
      hemi.removeFromParent()

      lampioes.length = 0
      ouvintesLuz.length = 0
    },
  }
}

export interface OpcoesTextura {
  /** Quando true, erro de rede ou aborto rejeita a promessa. */
  obrigatorio?: boolean
  signal?: AbortSignal
  carregador?: THREE.TextureLoader
}

interface EntradaTextura {
  url: string
  promessa: Promise<THREE.Texture>
  textura: THREE.Texture | null
  evictada: boolean
}

const cacheTexturas = new Map<string, EntradaTextura>()

async function decodificarImagem(imagem: unknown): Promise<void> {
  if (!imagem || typeof imagem !== 'object') return
  const img = imagem as { decode?: () => Promise<void> }
  if (typeof img.decode === 'function') {
    await img.decode().catch(() => {})
  }
}

function comAbortoTextura<T>(promessa: Promise<T>, url: string, signal?: AbortSignal): Promise<T> {
  if (!signal) return promessa
  if (signal.aborted) return Promise.reject(criarErroAborto(url, signal.reason))
  return new Promise<T>((resolve, reject) => {
    const aoAbortar = () => reject(criarErroAborto(url, signal.reason))
    signal.addEventListener('abort', aoAbortar, { once: true })
    promessa.then(
      val => { signal.removeEventListener('abort', aoAbortar); resolve(val) },
      err => { signal.removeEventListener('abort', aoAbortar); reject(err) },
    )
  })
}

function aplicarFonteTextura(destino: THREE.Texture, origem: THREE.Texture): void {
  if (origem.source) destino.source = origem.source
  else destino.image = origem.image
  destino.needsUpdate = true
}

function resolverUrlTexturaAtiva(url: string): string {
  if (/^(?:data:|blob:|https?:)/i.test(url)) return url
  return resolverUrlTextura(url, { perfil: selecionarPerfilAssets(), base: import.meta.env.BASE_URL })
}

/** Informa se a textura já foi carregada e decodificada no cache quente. */
export function texturaEmCache(url: string): boolean {
  const resolvida = resolverUrlTexturaAtiva(url)
  const e = cacheTexturas.get(resolvida) ?? cacheTexturas.get(url)
  return Boolean(e && !e.evictada && e.textura !== null)
}

/** Evicta do cache de texturas todas as URLs que não estejam em `manter`. */
export function descartarTexturasExceto(manter: ReadonlySet<string>): string[] {
  const descartadas: string[] = []
  for (const [url, entrada] of [...cacheTexturas.entries()]) {
    if (manter.has(url)) continue
    entrada.evictada = true
    cacheTexturas.delete(url)
    if (entrada.textura) {
      const img = (entrada.textura as { image?: unknown }).image
      if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
        try { img.close() } catch { /* já liberado */ }
      }
      entrada.textura.dispose?.()
      entrada.textura = null
    }
    descartadas.push(url)
  }
  return descartadas
}

/** Limpa completamente o cache de texturas de ambiente/chão/água. */
export function limparCacheTexturas(): string[] {
  return descartarTexturasExceto(new Set())
}

function obterEntradaTextura(url: string, loader: THREE.TextureLoader): { entrada: EntradaTextura; emCache: boolean } {
  const existente = cacheTexturas.get(url)
  if (existente && !existente.evictada) {
    return { entrada: existente, emCache: existente.textura !== null }
  }
  const entrada: EntradaTextura = {
    url,
    promessa: null as unknown as Promise<THREE.Texture>,
    textura: null,
    evictada: false,
  }
  const ehSpy = 'mock' in loader.load
  const ehLoaderPadrao = typeof loader.load === 'function' && !ehSpy && loader.load.toString().includes('ImageLoader')
  const semDomImagem = typeof document === 'undefined' || typeof Image === 'undefined'

  if (ehLoaderPadrao && semDomImagem) {
    // Ambiente de teste/servidor sem DOM nem mock customizado: fallback seguro e imediato.
    const t = new THREE.Texture()
    entrada.textura = t
    entrada.promessa = Promise.resolve(t)
    cacheTexturas.set(url, entrada)
    return { entrada, emCache: true }
  }

  let sincrona: THREE.Texture | null = null
  const carregarBruto = (): Promise<THREE.Texture> => {
    if (typeof loader.load === 'function' && (loader.load.length >= 2 || ehSpy)) {
      return new Promise<THREE.Texture>((resolve, reject) => {
        let finalizada = false
        loader.load(
          url,
          loaded => {
            if (finalizada) return
            finalizada = true
            const img = loaded.image as { decode?: () => Promise<void> } | undefined
            if (img && typeof img.decode === 'function') {
              void decodificarImagem(img).then(() => resolve(loaded))
            } else {
              resolve(loaded)
            }
          },
          undefined,
          err => {
            if (finalizada) return
            finalizada = true
            reject(err)
          },
        )
      })
    }
    if (typeof loader.loadAsync === 'function' && !ehLoaderPadrao) {
      return loader.loadAsync(url).then(async loaded => {
        await decodificarImagem(loaded.image)
        return loaded
      })
    }
    // Mock enxuto `load(url) { return new Texture() }` sem callbacks: resolve imediatamente sem travar.
    sincrona = loader.load(url)
    return Promise.resolve(sincrona)
  }

  entrada.promessa = carregarBruto()
    .then(tex => {
      if (entrada.evictada) {
        tex.dispose?.()
        throw criarErroAborto(url, 'textura evictada')
      }
      entrada.textura = tex
      return tex
    })
    .catch(err => {
      if (cacheTexturas.get(url) === entrada) cacheTexturas.delete(url)
      if (ehErroAborto(err)) throw err
      const detalhe = err instanceof Error ? err.message : String(err)
      throw new Error(`Falha ao carregar textura "${url}": ${detalhe}`, { cause: err })
    })
  entrada.promessa.catch(() => {})
  if (sincrona) entrada.textura = sincrona
  cacheTexturas.set(url, entrada)
  return { entrada, emCache: Boolean(sincrona) }
}

/**
 * Cria uma instância própria de `THREE.Texture` ligada à carga/decodificação de `url`.
 * Cada chamador recebe sua própria `Texture` (descartável na troca de cidade) compartilhando o `Source` decodificado.
 */
export function carregarTexturaComCarga(url: string, opcoes: OpcoesTextura = {}): {
  textura: THREE.Texture
  pronto: Promise<THREE.Texture>
  emCache: boolean
} {
  const urlResolvida = resolverUrlTexturaAtiva(url)
  const tex = new THREE.Texture()
  if (opcoes.signal?.aborted) {
    const err = criarErroAborto(urlResolvida, opcoes.signal.reason)
    return {
      textura: tex,
      pronto: opcoes.obrigatorio ? Promise.reject(err) : Promise.resolve(tex),
      emCache: false,
    }
  }
  const loader = opcoes.carregador ?? carregador
  const { entrada, emCache } = obterEntradaTextura(urlResolvida, loader)
  if (entrada.textura) {
    aplicarFonteTextura(tex, entrada.textura)
    return { textura: tex, pronto: Promise.resolve(tex), emCache: true }
  }
  const pronto = comAbortoTextura(entrada.promessa, urlResolvida, opcoes.signal).then(
    master => {
      aplicarFonteTextura(tex, master)
      return tex
    },
    err => {
      if (opcoes.obrigatorio || ehErroAborto(err)) throw err
      console.warn('textura', urlResolvida, err)
      return tex
    },
  )
  return { textura: tex, pronto, emCache }
}

/** Carrega e aguarda a decodificação de uma textura (`obrigatorio: true` propaga falha de rede). */
export function carregarTextura(url: string, opcoes: OpcoesTextura = {}): Promise<THREE.Texture> {
  return carregarTexturaComCarga(url, opcoes).pronto
}

function configurarTexturaChao(t: THREE.Texture, renderer: THREE.WebGLRenderer, largura: number, profundidade: number): THREE.Texture {
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  t.repeat.set(largura / 2.4, profundidade / 2.4)
  return t
}

/** Chão da cidade (`MapData.ambiente.chao`) ou o paralelepípedo pintado do acervo (cada pedra ~25 cm). */
export function texturaChao(renderer: THREE.WebGLRenderer, largura: number, profundidade: number, chao?: string) {
  const t = carregador.load(urlChao(chao))
  return configurarTexturaChao(t, renderer, largura, profundidade)
}

/** Versão com acompanhamento de carga/decodificação para pré-carregamento de cena. */
export function prepararTexturaChao(
  renderer: THREE.WebGLRenderer,
  largura: number,
  profundidade: number,
  chao?: string,
  opcoes: OpcoesTextura = {},
): { textura: THREE.Texture; pronto: Promise<THREE.Texture>; emCache: boolean } {
  const res = carregarTexturaComCarga(urlChao(chao), opcoes)
  configurarTexturaChao(res.textura, renderer, largura, profundidade)
  return res
}

/** Versão assíncrona de `texturaChao`: aguarda carga e decodificação da imagem. */
export function carregarTexturaChao(
  renderer: THREE.WebGLRenderer,
  largura: number,
  profundidade: number,
  chao?: string,
  opcoes: OpcoesTextura = {},
): Promise<THREE.Texture> {
  return prepararTexturaChao(renderer, largura, profundidade, chao, opcoes).pronto
}

function construirMaterialAgua(n1: THREE.Texture, n2: THREE.Texture, rapida: boolean): THREE.MeshPhysicalMaterial {
  for (const n of [n1, n2]) { n.wrapS = n.wrapT = THREE.RepeatWrapping }
  const m = new THREE.MeshPhysicalMaterial({
    color: '#6fa6b8', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.72,
    normalMap: n1, normalScale: new THREE.Vector2(0.55, 0.55), clearcoat: 1, clearcoatRoughness: 0.08,
    clearcoatNormalMap: n2, clearcoatNormalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.4,
  })
  m.userData.velocidade = rapida ? 0.9 : 0.12
  return m
}

/** Água que corre: duas normal maps cruzando, reflexo do céu e transparência sobre o leito. */
export function materialAgua(rapida: boolean) {
  const [u1, u2] = urlsTexturasAgua()
  const n1 = carregador.load(u1), n2 = carregador.load(u2)
  return construirMaterialAgua(n1, n2, rapida)
}

/** Versão com acompanhamento de carga/decodificação das duas normal maps da água. */
export function prepararMaterialAgua(rapida: boolean, opcoes: OpcoesTextura = {}): {
  material: THREE.MeshPhysicalMaterial
  pronto: Promise<THREE.MeshPhysicalMaterial>
  emCache: boolean
} {
  const [u1, u2] = urlsTexturasAgua()
  const r1 = carregarTexturaComCarga(u1, opcoes)
  const r2 = carregarTexturaComCarga(u2, opcoes)
  const material = construirMaterialAgua(r1.textura, r2.textura, rapida)
  const pronto = Promise.all([r1.pronto, r2.pronto]).then(() => material)
  return { material, pronto, emCache: r1.emCache && r2.emCache }
}

/** Versão assíncrona de `materialAgua`: aguarda decodificação das normal maps. */
export function carregarMaterialAgua(rapida: boolean, opcoes: OpcoesTextura = {}): Promise<THREE.MeshPhysicalMaterial> {
  return prepararMaterialAgua(rapida, opcoes).pronto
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
