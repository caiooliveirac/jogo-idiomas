// Multidão na cena: figurantes a pé (src/core/multidao.ts), ciclistas na volta da praça e pombos na fonte.
// Leve para celular: modelos de 0,5–1 MB carregados depois da cena, clipes transferidos uma vez por
// modelo, e só anima quem está perto do jogador; longe, some. #592: cada figurante tem modelo, paleta,
// silhueta, postura, ritmo e fase próprios (core › Aparencia); a fase de entrada vem do relógio do
// mundo (ms), as paradas alternam atividades do lugar e olham para a barraca/marco, e os materiais
// clonados pela tintura são descartados na troca de hora.
import * as THREE from 'three'
import { ator, type Ator } from './modelo.ts'
import { animador, perfilFigurante, type Animar } from './animador.ts'
import { vivacidade, jeitos, type Vivacidade } from './vivacidade.ts'
import { bicicleta, ciclista, medidas, type Bicicleta, type Ciclista } from './bicicleta.ts'
import { multidao, ondeEsta, reagir, type ConteudoMultidao, type Figurante, type Heroi } from '../core/multidao.ts'
import { novoPedal, passoPedal, rumoAte, type EstadoPedal } from '../core/pedal.ts'
import { comportamento, sementeDe, type Comportamento, type Gesto } from '../core/comportamento.ts'
import { corposFigurantes } from '../content/elenco.ts'
import { isBlocked, type MapData } from '../core/map.ts'
import type { Vec } from '../core/types.ts'
import { descartarArvore } from './descarte.ts'

/** Distâncias (m) do jogador: anima até `animar`, mostra até `mostrar`. */
export const alcance = { animar: 38, mostrar: 60 }

interface Vivo {
  f: Figurante
  ator: Ator | null
  animar: Animar | null
  /** materiais clonados pela tintura: descartados na troca de hora e no descarte da cena (GPU do celular) */
  materiaisTingidos: THREE.Material[]
  bike?: { b: Bicicleta; rider: Ciclista | null; pedal: EstadoPedal; alvo: number; pos: Vec }
  /** reação ao herói: último aceno e passo para o lado em curso (suavizado) */
  aceno: number
  desvio: Vec
  vida?: Vivacidade | null
  /** comportamento próprio: alterna atividades na parada e jeitos de andar (#592) */
  mente: Comportamento | null
}

/**
 * Paletas de roupa curadas (#592): cores distinguíveis entre si, com contraste sobre o chão claro
 * da praça. `roupa` tinge o tronco/braços e `calca` pernas/calçado, por altura no shader — o rosto
 * e a textura pintada ficam intactos (a tintura multiplica, preservando o sombreado da textura).
 */
export const paletas: { roupa: string; calca: string }[] = [
  { roupa: '#a63d40', calca: '#3d405b' }, // tijolo + azul-escuro
  { roupa: '#3d5a80', calca: '#293241' }, // azul-aço + grafite
  { roupa: '#588157', calca: '#3a5a40' }, // verde-folha + verde-escuro
  { roupa: '#bc6c25', calca: '#606c38' }, // mostarda + oliva
  { roupa: '#7d5ba6', calca: '#4a4e69' }, // violeta + cinza-azulado
  { roupa: '#b5838d', calca: '#6d6875' }, // rosé + ameixa
  { roupa: '#e9c46a', calca: '#264653' }, // amarelo-claro + petróleo
  { roupa: '#8d99ae', calca: '#2b2d42' }, // cinza-claro + quase-preto
]

/** Gira devagar até o ângulo alvo pelo menor caminho (sem estalo de 180°), como scene.ts › virar. */
function virar(o: THREE.Object3D, alvo: number, dt: number, taxa = 8) {
  const d = Math.atan2(Math.sin(alvo - o.rotation.y), Math.cos(alvo - o.rotation.y))
  o.rotation.y += d * (1 - Math.exp(-taxa * dt))
}

/**
 * Roupa de outra cor sem modelo novo: clona o material e tinge por altura no shader (tronco vs pernas),
 * preservando rosto e textura do cache GLTF. Devolve os clones para descarte seguro na troca de hora e em `dispose()`.
 */
export const tingir = (o: THREE.Object3D, paleta: { roupa: string; calca: string }, altura: number): THREE.Material[] => {
  const clones: THREE.Material[] = []
  // normaliza pelo canal mais forte: a tintura muda a cor sem escurecer a roupa
  const cor = (hex: string) => {
    const c = new THREE.Color(hex)
    const k = 1 / Math.max(c.r, c.g, c.b, 1e-3)
    return new THREE.Vector3(c.r * k, c.g * k, c.b * k)
  }
  const tint = cor(paleta.roupa), tintPerna = cor(paleta.calca)
  const corte = altura * 0.84, cortePerna = altura * 0.5
  o.traverse(x => {
    const m = x as THREE.Mesh
    if (!m.isMesh || m.name === 'sombra-contato') return
    const mats = (Array.isArray(m.material) ? m.material : [m.material]).map(mt => {
      const c = (mt as THREE.MeshStandardMaterial).clone()
      clones.push(c)
      if (c.isMeshStandardMaterial) {
        c.userData.tintura = { roupa: paleta.roupa, calca: paleta.calca, corte, cortePerna }
        c.onBeforeCompile = sh => {
          sh.uniforms.uTint = { value: tint }
          sh.uniforms.uTintPerna = { value: tintPerna }
          sh.uniforms.uCorte = { value: corte }
          sh.uniforms.uCortePerna = { value: cortePerna }
          // `transformed` já passou pelo skinning: a altura acompanha o gesto (cabeça fora da tintura)
          sh.vertexShader = 'varying float vTintY;\n' + sh.vertexShader.replace('#include <project_vertex>',
            '#include <project_vertex>\n\tvTintY = (modelMatrix * vec4(transformed, 1.0)).y;')
          sh.fragmentShader = 'varying float vTintY;\nuniform vec3 uTint;\nuniform vec3 uTintPerna;\nuniform float uCorte;\nuniform float uCortePerna;\n' +
            sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
\tfloat abaixo = 1.0 - smoothstep(uCorte - 0.06, uCorte + 0.06, vTintY);
\tfloat perna = 1.0 - smoothstep(uCortePerna - 0.06, uCortePerna + 0.06, vTintY);
\tdiffuseColor.rgb *= mix(vec3(1.0), mix(uTint, uTintPerna, perna), abaixo);`)
        }
      } else {
        c.color.lerp(new THREE.Color(paleta.roupa), 0.5)
      }
      return c
    })
    m.material = Array.isArray(m.material) ? mats : mats[0]
  })
  return clones
}

export interface OpcoesMultidao {
  /** Quando true, não dispara carregamento de figurantes até `iniciar()` ser chamado (evita competir com a entrada/corredor). */
  pausado?: boolean
}

/** `scene` é o grupo da rua (streetRoot): entrar num interior esconde a multidão junto. */
export function cenaMultidao(scene: THREE.Object3D, mapa: MapData, conteudo: ConteudoMultidao, opcoes: OpcoesMultidao = {}) {
  let horaAtual = -1
  let vivos: Vivo[] = []
  /** fase de entrada pelo relógio do mundo: entrar na mesma hora em instantes diferentes dá posições diferentes */
  let baseFase = 0
  let ativo = !opcoes.pausado
  let ultimoMs: number | null = null
  // Troca de cidade em página (#595) e troca de hora (#610): a cadeia de figurantes (um a cada 350 ms)
  // não pode sobreviver à cena nem à hora anterior — senão pendura fantasma e vaza GPU.
  // `dispose()` e `trocarHora()` cancelam imediatamente timer, carga em voo (AbortSignal) e geração.
  let cancelado = false
  let geracao = 0
  let timerPendente: ReturnType<typeof setTimeout> | null = null
  let resolverTimer: (() => void) | null = null
  let abortCtrl: AbortController | null = null
  const pombos = bandoDePombos(scene, conteudo.pontos.filter(p => p.serve.pombos).map(p => p.at))

  function cancelarPendentes() {
    if (timerPendente !== null) {
      clearTimeout(timerPendente)
      timerPendente = null
    }
    if (resolverTimer) {
      const fn = resolverTimer
      resolverTimer = null
      fn()
    }
    if (abortCtrl) {
      abortCtrl.abort()
      abortCtrl = null
    }
  }

  function descartarVivo(v: Vivo) {
    if (v.ator) {
      scene.remove(v.ator.root)
      for (const m of v.materiaisTingidos) m.dispose?.()
      v.materiaisTingidos.length = 0
      v.ator.dispose?.()
      v.ator = null
      v.animar = null
      v.vida = null
      v.mente = null
    }
    if (v.bike) {
      scene.remove(v.bike.b.grupo)
      descartarArvore(v.bike.b.grupo, { ignorarCompartilhados: true })
      v.bike.b.grupo.clear()
      v.bike = undefined
    }
  }

  function folga(minhaGeracao: number): Promise<void> {
    if (cancelado || minhaGeracao !== geracao) return Promise.resolve()
    return new Promise<void>(ok => {
      resolverTimer = ok
      timerPendente = setTimeout(() => {
        timerPendente = null
        resolverTimer = null
        ok()
      }, 350)
    })
  }

  async function montar(f: Figurante, minhaGeracao: number, signal: AbortSignal): Promise<Vivo | null> {
    if (cancelado || minhaGeracao !== geracao || signal.aborted) return null
    const ap = f.aparencia
    const corpo = corposFigurantes[f.corpo]
    const modelo = corpo.modelos[(ap?.modeloIdx ?? Math.floor(f.matiz * corpo.modelos.length)) % corpo.modelos.length]
    const so = [...new Set(Object.values(corpo.gestos).flat())] as string[]
    const a = await ator(modelo, corpo.altura, undefined, [...corpo.clipes], so, sementeDe(f.id), { signal, fatiarRetarget: true })
    if (!a) return null
    // cena descartada ou hora trocada durante a carga: não pendura malha na streetRoot morta/antiga
    if (cancelado || minhaGeracao !== geracao || signal.aborted) {
      a.dispose?.()
      return null
    }
    const v: Vivo = { f, ator: a, animar: null, materiaisTingidos: [], aceno: -99, desvio: { x: 0, z: 0 }, mente: null }
    // silhueta própria: mais alto/baixo e mais largo/estreito; a base continua em y = 0 (pés no chão)
    const escalaLargura = ap?.escalaLargura ?? (0.96 + f.matiz * 0.08)
    const escalaAltura = ap?.escalaAltura ?? (0.96 + f.matiz * 0.08)
    const paletaIdx = ap?.paletaIdx ?? Math.floor(f.matiz * paletas.length)
    a.root.scale.set(escalaLargura, escalaAltura, escalaLargura)
    v.materiaisTingidos = tingir(a.root, paletas[paletaIdx % paletas.length], corpo.altura * escalaAltura)
    a.root.visible = false
    scene.add(a.root)
    v.animar = animador(a, corpo.gestos as unknown as Partial<Record<Gesto, string[]>>, sementeDe(f.id))
    // semente extra ≠ 0: primeiro gesto, fase e jeito de andar próprios desde o primeiro quadro;
    // o estilo de andar sorteado na aparência entra na semente e o ritmo estica as atividades
    v.mente = comportamento(f.id, perfilFigurante(f.corpo, ap?.ritmo ?? 1), 1 + (ap?.estiloAndar ?? 0) + (sementeDe(f.id) % 99991))
    if (f.papel === 'ciclista') {
      const paleta = paletas[paletaIdx % paletas.length]
      const b = bicicleta(medidas(a.root), { quadro: paleta.roupa, creme: '#efe2c4', pneu: '#2a2522', aco: '#b9b6ad', couro: '#6b4329', farol: '#f6e7a8' })
      b.grupo.visible = false; scene.add(b.grupo)
      const volta = conteudo.voltaCiclistas
      const i0 = Math.floor((ap?.fase ?? f.matiz) * volta.length) % volta.length
      v.bike = { b, rider: ciclista(a.root), pedal: { ...novoPedal(), v: f.velocidade * 0.8 }, alvo: (i0 + 1) % volta.length, pos: { ...volta[i0] } }
      const p1 = volta[v.bike.alvo]
      v.bike.pedal.rumo = Math.atan2(p1.x - volta[i0].x, p1.z - volta[i0].z)
    }
    return v
  }

  function trocarHora(ms: number) {
    if (cancelado) return
    baseFase = (ms % 3_600_000) / 1000
    geracao++
    const minhaGeracao = geracao
    cancelarPendentes()
    // materiais clonados pela tintura não podem vazar na GPU do celular a cada troca de hora
    for (const v of vivos) descartarVivo(v)
    const fs = multidao(conteudo, mapa, ms)
    vivos = fs.map(f => ({ f, ator: null, animar: null, materiaisTingidos: [], aceno: -99, desvio: { x: 0, z: 0 }, mente: null }))
    const ctrl = new AbortController()
    abortCtrl = ctrl
    // carrega um por vez para não travar o quadro; cancela imediatamente em `dispose()` ou nova troca de hora
    void (async () => {
      for (let i = 0; i < fs.length; i++) {
        await folga(minhaGeracao) // entre um e outro, o quadro respira (transferir clipes custa CPU no celular)
        if (cancelado || minhaGeracao !== geracao || ctrl.signal.aborted) return // cena descartada ou hora trocada: não pede modelo novo
        const f = fs[i]
        const v = await montar(f, minhaGeracao, ctrl.signal).catch(() => null)
        if (cancelado || minhaGeracao !== geracao || ctrl.signal.aborted) {
          if (v) descartarVivo(v)
          return
        }
        if (v && vivos[i]?.f === f) vivos[i] = v
        else if (v) descartarVivo(v)
      }
    })()
  }

  return {
    /** quantos estão animando agora (para medir o custo no celular) */
    animados: 0,
    /** Libera o carregamento da multidão quando criada com `{ pausado: true }`. */
    iniciar() {
      if (cancelado || ativo) return
      ativo = true
      if (ultimoMs !== null && horaAtual === -1) {
        horaAtual = Math.floor(ultimoMs / 3_600_000)
        trocarHora(ultimoMs)
      }
    },
    iniciada: () => ativo && !cancelado,
    update(ms: number, t: number, dt: number, heroi: Heroi) {
      if (cancelado) return
      ultimoMs = ms
      const jogador = heroi.pos
      if (ativo) {
        const hora = Math.floor(ms / 3_600_000)
        if (hora !== horaAtual) { horaAtual = hora; trocarHora(ms) }
      }
      let n = 0
      for (const v of vivos) {
        const a = v.ator
        if (!a || !v.animar) continue
        if (v.bike) {
          const { b, pedal } = v.bike
          const volta = conteudo.voltaCiclistas
          const p = v.bike.pos, de = { x: p.x, z: p.z }
          let c = rumoAte(pedal, de, volta[v.bike.alvo])
          if (!c) { v.bike.alvo = (v.bike.alvo + 1) % volta.length; c = rumoAte(pedal, de, volta[v.bike.alvo]) }
          // ciclista da cidade não para nos pontos da volta: pedala sempre
          if (c) { c.frear = 0; c.acelerar = pedal.v < v.f.velocidade ? 1 : 0 }
          passoPedal(pedal, c ?? { acelerar: 0, frear: 0, virar: 0 }, dt, (d, dir) => { p.x += dir.x * d; p.z += dir.z * d; return d })
          const longe = Math.hypot(p.x - jogador.x, p.z - jogador.z)
          const vis = longe < alcance.mostrar
          a.root.visible = b.grupo.visible = vis
          if (!vis) continue
          b.grupo.position.set(p.x, 0, p.z); b.grupo.rotation.set(0, pedal.rumo, 0)
          b.atualizar(pedal)
          // a pose leva a raiz até o selim; a posição de verdade fica em `pos` (física)
          a.root.position.set(p.x, 0, p.z)
          a.root.rotation.set(0, pedal.rumo, pedal.inclinacao, 'YXZ')
          if (longe < alcance.animar) {
            n++
            v.animar('ocioso', 0); a.update(dt)
          }
          b.grupo.updateMatrixWorld(true)
          const L = (q: THREE.Vector3) => b.grupo.localToWorld(q.clone())
          const [pE, pD] = b.pedais().map(L), [gE, gD] = b.punhos().map(L)
          if (longe < alcance.animar) v.bike.rider?.posar({ selim: L(b.selim()), pedais: [pE, pD], punhos: [gE, gD], frente: new THREE.Vector3(Math.sin(pedal.rumo), 0, Math.cos(pedal.rumo)) })
          continue
        }
        // relógio do mundo na entrada (baseFase) + tempo da cena: reentrar na mesma hora em outro
        // instante pega a rotina em outra fase, sem acelerar a caminhada nem dar salto
        const e = ondeEsta(v.f, baseFase + t)
        const longe = Math.hypot(e.pos.x - jogador.x, e.pos.z - jogador.z)
        a.root.visible = longe < alcance.mostrar
        if (!a.root.visible) continue
        // reação ao herói (src/core/multidao.ts › reagir): desvia da bicicleta, olha, acena, ouve a campainha
        const r = longe < 12 ? reagir({ corpo: v.f.corpo, pos: e.pos, ultimoAceno: v.aceno }, heroi, t) : null
        if (r) v.aceno = r.acenou
        let alvo = r?.desvio ?? { x: 0, z: 0 }
        // nunca desvia para dentro de prédio, barraca ou água
        if (isBlocked(mapa, { x: e.pos.x + alvo.x, z: e.pos.z + alvo.z })) alvo = { x: 0, z: 0 }
        const k = Math.min(1, dt * 6)
        v.desvio.x += (alvo.x - v.desvio.x) * k; v.desvio.z += (alvo.z - v.desvio.z) * k
        a.root.position.set(e.pos.x + v.desvio.x, 0, e.pos.z + v.desvio.z)
        // giro suave: para o herói quando reage, para a barraca/fonte/marco onde parou, ou na direção da marcha
        const rumo = r?.olhar && e.v === 0 ? Math.atan2(jogador.x - e.pos.x, jogador.z - e.pos.z)
          : e.v > 0 ? Math.atan2(e.dir.x, e.dir.z)
          : e.olharPara ? Math.atan2(e.olharPara.x - e.pos.x, e.olharPara.z - e.pos.z)
          : null
        if (rumo !== null) virar(a.root, rumo, dt, e.v > 0 ? 10 : 4.5)
        if (longe < alcance.animar) {
          n++
          // comportamento próprio: alterna atividades do lugar durante a parada e jeitos de andar;
          // a reação ao herói (aceno) tem prioridade sobre a rotina
          const d = v.mente?.decidir({ t: baseFase + t, velocidade: e.v, conversando: false, distJogador: Infinity, lugar: e.lugar })
          const g = r?.gesto ?? (e.v > 0 ? (d?.gesto ?? 'andar') : (d?.gesto ?? e.gesto ?? 'ocioso'))
          v.animar(g, e.v)
          a.update(dt)
          // de perto: respira, tem postura própria (jeito da aparência) e vira a cabeça para o herói quando reage
          if (longe < 15) {
            if (v.vida === undefined) v.vida = vivacidade(a.root, jeitos[v.f.aparencia?.jeito ?? 'normal'] ?? jeitos.normal, sementeDe(v.f.id) % 1000)
            v.vida?.update(dt, r?.olhar ? new THREE.Vector3(jogador.x, 1.6, jogador.z) : null, false)
          }
        }
      }
      this.animados = n
      pombos.update(t, dt, jogador)
    },
    /** Cancela imediatamente qualquer carregamento/timer pendente e libera raízes, materiais tingidos, bicicletas e pombos. */
    dispose() {
      if (cancelado) return
      cancelado = true
      geracao++
      cancelarPendentes()
      for (const v of vivos) descartarVivo(v)
      vivos = []
      pombos.dispose()
      this.animados = 0
    },
  }
}

/** Pombos de Freiburg: bicam o chão perto da fonte, voam quando o jogador chega perto e voltam depois. */
export function bandoDePombos(scene: THREE.Object3D, ninhos: Vec[], porNinho = 6) {
  const cinza = new THREE.MeshStandardMaterial({ color: '#8a8f99', roughness: 0.9 })
  const pescoco = new THREE.MeshStandardMaterial({ color: '#5f7a72', roughness: 0.6, metalness: 0.2 })
  const bico = new THREE.MeshStandardMaterial({ color: '#d9a45a' })
  const corpo = new THREE.SphereGeometry(0.09, 8, 6), cabeca = new THREE.SphereGeometry(0.045, 8, 6), cauda = new THREE.ConeGeometry(0.05, 0.12, 5)
  const asa = new THREE.BoxGeometry(0.16, 0.01, 0.08), ponta = new THREE.ConeGeometry(0.012, 0.03, 4)
  const aves = ninhos.flatMap((n, i) => Array.from({ length: porNinho }, (_, j) => {
    const g = new THREE.Group()
    const c = new THREE.Mesh(corpo, cinza); c.scale.set(0.9, 0.8, 1.3); g.add(c)
    const cab = new THREE.Group(); cab.position.set(0, 0.07, 0.1); g.add(cab)
    cab.add(new THREE.Mesh(cabeca, pescoco))
    const b = new THREE.Mesh(ponta, bico); b.rotation.x = Math.PI / 2; b.position.z = 0.05; cab.add(b)
    const t = new THREE.Mesh(cauda, cinza); t.rotation.x = -Math.PI / 2 - 0.3; t.position.set(0, 0.01, -0.14); g.add(t)
    const asas = [-1, 1].map(l => { const w = new THREE.Mesh(asa, cinza); w.position.set(l * 0.08, 0.03, 0); g.add(w); return w })
    g.traverse(x => { if ((x as THREE.Mesh).isMesh) x.castShadow = true })
    const semente = i * 31 + j * 7
    const casa = { x: n.x + Math.cos(semente) * (0.6 + (j % 3) * 0.5), z: n.z + Math.sin(semente * 1.3) * (0.6 + (j % 2) * 0.6) }
    g.position.set(casa.x, 0.08, casa.z)
    scene.add(g)
    return { g, cab, asas, casa, semente, voo: -1 }
  }))
  let descartado = false
  return {
    update(t: number, dt: number, jogador: Vec) {
      if (descartado) return
      for (const a of aves) {
        const d = Math.hypot(a.casa.x - jogador.x, a.casa.z - jogador.z)
        if (a.voo < 0 && d < 2.8) a.voo = 0
        if (a.voo >= 0) {
          // voo: sobe e se afasta do jogador; volta depois de 9 s, se ele saiu de perto
          a.voo += dt
          const fora = { x: a.casa.x - jogador.x, z: a.casa.z - jogador.z }, L = Math.hypot(fora.x, fora.z) || 1
          const k = Math.min(1, a.voo / 1.5)
          a.g.position.set(a.casa.x + (fora.x / L) * 6 * k, 0.08 + Math.sin(Math.min(Math.PI, a.voo)) * 3 + (a.voo > 3 ? 4 : 0), a.casa.z + (fora.z / L) * 6 * k)
          for (const [i, w] of a.asas.entries()) w.rotation.z = (i ? 1 : -1) * Math.sin(t * 28 + a.semente) * 0.9
          a.g.visible = a.voo < 4
          if (a.voo > 9 && d > 5) { a.voo = -1; a.g.visible = true; a.g.position.set(a.casa.x, 0.08, a.casa.z) }
          continue
        }
        // no chão: anda um pouco e bica
        const s = t * 0.7 + a.semente
        a.g.position.set(a.casa.x + Math.sin(s) * 0.25, 0.08, a.casa.z + Math.cos(s * 0.8) * 0.25)
        a.g.rotation.y = Math.atan2(Math.cos(s), -Math.sin(s * 0.8) * 0.8)
        a.cab.rotation.x = Math.max(0, Math.sin(t * 6 + a.semente)) * 0.9
        for (const [i, w] of a.asas.entries()) w.rotation.z = (i ? 1 : -1) * 0.05
      }
    },
    dispose() {
      if (descartado) return
      descartado = true
      for (const a of aves) { scene.remove(a.g); a.g.clear() }
      aves.length = 0
      for (const g of [corpo, cabeca, cauda, asa, ponta]) g.dispose()
      for (const m of [cinza, pescoco, bico]) m.dispose()
    },
  }
}
