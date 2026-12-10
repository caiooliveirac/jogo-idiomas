// Construtor procedural de cenários 3D estilo diorama chibi para os 3 mapas de Dublin (/jogo/3d/).
// Dirigido diretamente por Mapa2D (src/cliente2d/mapa.ts): 1 tile = 1 unidade 3D (x -> +X, y -> +Z).
// Uso extensivo de InstancedMesh e geometrias compartilhadas para manter 60fps.

import * as THREE from 'three'
import type { Mapa2D, NpcId2D, TileId } from '../cliente2d/mapa.ts'
import {
  PALETA_DIORAMA,
  obterMaterialBasico,
  obterMaterialStandard,
  obterMaterialToon,
  obterTexturaProcedural,
} from './materiais.ts'
import {
  atualizarAnimacaoChibi,
  criarPersonagemChibi,
  type PersonagemChibi3D,
} from './personagens.ts'

export const ESCALA_TILE_3D = 1 as const

export interface Mapa3DConstruido {
  readonly mapa: Mapa2D
  readonly grupo: THREE.Group
  readonly npcs: ReadonlyMap<NpcId2D, PersonagemChibi3D>
  readonly malaGrupo: THREE.Group | null
  readonly placasGrupos: readonly THREE.Object3D[]
  readonly portaisGrupos: readonly THREE.Object3D[]
  readonly definirVisibilidadeMala: (mostrar: boolean) => void
  readonly atualizarAnimacao: (tempoMs: number, dtSec: number) => void
  readonly descartar: () => void
}

interface CoordTile {
  readonly x: number
  readonly y: number
}

interface InstanciaTransform {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly sx?: number
  readonly sy?: number
  readonly sz?: number
  readonly ry?: number
  readonly cor?: number
}

function centroTileX(tx: number): number {
  return (tx + 0.5) * ESCALA_TILE_3D
}

function centroTileZ(ty: number): number {
  return (ty + 0.5) * ESCALA_TILE_3D
}

function hashDet(x: number, y: number, sal = 1): number {
  const s = Math.sin((x + 17.3) * 12.9898 + (y + 31.7) * 78.233 + sal * 37.719) * 43758.5453
  return s - Math.floor(s)
}

function coletarTiles(mapa: Mapa2D, tipo: TileId): CoordTile[] {
  const lista: CoordTile[] = []
  for (let y = 0; y < mapa.altura; y++) {
    const linha = mapa.grade[y]
    for (let x = 0; x < mapa.largura; x++) {
      if (linha[x] === tipo) lista.push({ x, y })
    }
  }
  return lista
}

function coletarTilesConjunto(mapa: Mapa2D, tipos: ReadonlySet<TileId>): CoordTile[] {
  const lista: CoordTile[] = []
  for (let y = 0; y < mapa.altura; y++) {
    const linha = mapa.grade[y]
    for (let x = 0; x < mapa.largura; x++) {
      if (tipos.has(linha[x])) lista.push({ x, y })
    }
  }
  return lista
}

/** Cria um telhado duas-águas leve (6 triângulos) com normais planas e UVs limpas por vertente. */
function criarGeometriaTelhadoDuasAguas(largura: number, profundidade: number, altura: number): THREE.BufferGeometry {
  const hw = largura / 2
  const hd = profundidade / 2
  const posicoes = new Float32Array([
    // Vertente sul (+Z)
    -hw, 0, hd, hw, 0, hd, hw, altura, 0,
    -hw, 0, hd, hw, altura, 0, -hw, altura, 0,
    // Vertente norte (-Z)
    hw, 0, -hd, -hw, 0, -hd, -hw, altura, 0,
    hw, 0, -hd, -hw, altura, 0, hw, altura, 0,
    // Empena oeste (-X)
    -hw, 0, -hd, -hw, 0, hd, -hw, altura, 0,
    // Empena leste (+X)
    hw, 0, hd, hw, 0, -hd, hw, altura, 0,
  ])
  const uvs = new Float32Array([
    0, 0, largura, 0, largura, 1,
    0, 0, largura, 1, 0, 1,
    0, 0, largura, 0, largura, 1,
    0, 0, largura, 1, 0, 1,
    0, 0, 1, 0, 0.5, 1,
    0, 0, 1, 0, 0.5, 1,
  ])
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(posicoes, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  return geo
}

function preencherInstancedMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  itens: readonly InstanciaTransform[],
  opcoes: { readonly nome: string; readonly castShadow?: boolean; readonly receiveShadow?: boolean },
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geo, mat, itens.length)
  mesh.name = opcoes.nome
  mesh.castShadow = opcoes.castShadow ?? false
  mesh.receiveShadow = opcoes.receiveShadow ?? true

  const dummy = new THREE.Object3D()
  const cor = new THREE.Color()
  let usaCor = false

  for (let i = 0; i < itens.length; i++) {
    const it = itens[i]
    dummy.position.set(it.x, it.y, it.z)
    dummy.rotation.set(0, it.ry ?? 0, 0)
    dummy.scale.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    if (it.cor !== undefined) {
      usaCor = true
      cor.setHex(it.cor)
      mesh.setColorAt(i, cor)
    }
  }
  mesh.instanceMatrix.needsUpdate = true
  if (usaCor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  return mesh
}

/** Constrói a mala verde de couro de Dublin com alça, fechos de latão, etiqueta "E. D." e halo sutil. */
function criarObjetoMalaVerde(
  registrarGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): { readonly grupo: THREE.Group; readonly anelBrilho: THREE.Mesh } {
  const grupo = new THREE.Group()
  grupo.name = 'objeto-mala-verde'

  const matCouro = obterMaterialToon('mala-couro', { color: PALETA_DIORAMA.malaCouro })
  const matFaixa = obterMaterialToon('mala-faixa', { color: PALETA_DIORAMA.malaDetalhe })
  const matAlca = obterMaterialToon('mala-alca', { color: PALETA_DIORAMA.malaAlca })
  const matLatao = obterMaterialStandard('mala-latao', {
    color: PALETA_DIORAMA.malaLatao,
    roughness: 0.25,
    metalness: 0.72,
  })
  const matEtiqueta = obterMaterialToon('mala-etiqueta', { color: PALETA_DIORAMA.malaEtiqueta })
  const matBrilho = obterMaterialBasico('mala-halo', {
    color: PALETA_DIORAMA.destaqueToque,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  // Halo suave no piso para destacar o objeto interativo
  const geoHalo = registrarGeo(new THREE.RingGeometry(0.32, 0.44, 20))
  geoHalo.rotateX(-Math.PI / 2)
  const anelBrilho = new THREE.Mesh(geoHalo, matBrilho)
  anelBrilho.position.y = 0.065
  grupo.add(anelBrilho)

  // Corpo principal de couro verde
  const geoCorpo = registrarGeo(new THREE.BoxGeometry(0.62, 0.4, 0.34))
  const corpo = new THREE.Mesh(geoCorpo, matCouro)
  corpo.position.y = 0.25
  corpo.castShadow = true
  corpo.receiveShadow = true
  grupo.add(corpo)

  // Cintas reforçadas verticais
  const geoCinta = registrarGeo(new THREE.BoxGeometry(0.075, 0.415, 0.356))
  for (const cx of [-0.18, 0.18]) {
    const cinta = new THREE.Mesh(geoCinta, matFaixa)
    cinta.position.set(cx, 0.25, 0)
    cinta.castShadow = true
    grupo.add(cinta)
  }

  // Alça superior em arco
  const geoAlca = registrarGeo(new THREE.TorusGeometry(0.11, 0.028, 6, 12, Math.PI))
  const alca = new THREE.Mesh(geoAlca, matAlca)
  alca.position.set(0, 0.45, 0)
  alca.castShadow = true
  grupo.add(alca)

  // Fechos de latão na tampa
  const geoFecho = registrarGeo(new THREE.BoxGeometry(0.065, 0.055, 0.04))
  for (const fx of [-0.18, 0.18]) {
    const fecho = new THREE.Mesh(geoFecho, matLatao)
    fecho.position.set(fx, 0.38, 0.175)
    grupo.add(fecho)
  }

  // Etiqueta creme "E. D." inclinada na lateral da alça
  const geoEtiqueta = registrarGeo(new THREE.BoxGeometry(0.14, 0.09, 0.018))
  const etiqueta = new THREE.Mesh(geoEtiqueta, matEtiqueta)
  etiqueta.position.set(0.16, 0.46, 0.11)
  etiqueta.rotation.set(0.2, 0.25, -0.35)
  grupo.add(etiqueta)

  // Leve angulação charmosa na plataforma
  grupo.rotation.y = -0.22

  return { grupo, anelBrilho }
}

/** Constrói a cena 3D completa de um Mapa2D de Dublin (exterior ou interiores em corte diorama). */
/** Altura da superfície caminhável, compartilhada por personagens e feedback no chão. */
export function alturaPiso3D(mapa: Mapa2D, x: number, y: number): number {
  if (mapa.id === 'interior-connolly') return y <= 3 ? 0.05 : 0
  if (mapa.id !== 'exterior') return 0
  const tile = mapa.grade[y]?.[x]
  if (tile === 'ponte') return 0.12
  if (tile === 'rua') return 0.018
  if (tile === 'grama') return 0
  return (y >= 15 && x >= 8 && x <= 15) || (y === 3 && x >= 14 && x <= 18) ? 0.043 : 0.05
}

export function construirMapa3D(mapa: Mapa2D): Mapa3DConstruido {
  const grupo = new THREE.Group()
  grupo.name = `mapa-${mapa.id}`

  const geometriasCriadas: THREE.BufferGeometry[] = []
  const registrarGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometriasCriadas.push(geo)
    return geo
  }

  const npcs = new Map<NpcId2D, PersonagemChibi3D>()
  const placasGrupos: THREE.Object3D[] = []
  const portaisGrupos: THREE.Object3D[] = []
  const animadores: Array<(tempoMs: number, dtSec: number) => void> = []
  let malaGrupo: THREE.Group | null = null

  const adicionarMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    opcoes: {
      readonly nome?: string
      readonly castShadow?: boolean
      readonly receiveShadow?: boolean
      readonly rx?: number
      readonly ry?: number
      readonly rz?: number
      readonly pai?: THREE.Object3D
    } = {},
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(x, y, z)
    if (opcoes.rx) mesh.rotation.x = opcoes.rx
    if (opcoes.ry) mesh.rotation.y = opcoes.ry
    if (opcoes.rz) mesh.rotation.z = opcoes.rz
    if (opcoes.nome) mesh.name = opcoes.nome
    mesh.castShadow = opcoes.castShadow ?? false
    mesh.receiveShadow = opcoes.receiveShadow ?? true
    ;(opcoes.pai ?? grupo).add(mesh)
    return mesh
  }

  if (mapa.id === 'exterior') {
    construirExteriorDublin(mapa, grupo, registrarGeo, adicionarMesh, placasGrupos, portaisGrupos, animadores)
  } else if (mapa.id === 'interior-connolly') {
    construirInteriorConnolly(mapa, grupo, registrarGeo, adicionarMesh, placasGrupos, portaisGrupos)
  } else {
    construirInteriorLantern(mapa, grupo, registrarGeo, adicionarMesh, placasGrupos, portaisGrupos)
  }

  // Objetos interativos declarados em mapa.objetos (ex.: mala-verde na plataforma 2)
  for (const obj of mapa.objetos) {
    if (obj.id === 'mala-verde') {
      const { grupo: gMala, anelBrilho } = criarObjetoMalaVerde(registrarGeo)
      gMala.position.set(centroTileX(obj.x), alturaPiso3D(mapa, obj.x, obj.y), centroTileZ(obj.y))
      grupo.add(gMala)
      malaGrupo = gMala
      animadores.push(tempoMs => {
        if (!gMala.visible) return
        const pulso = 0.92 + Math.sin(tempoMs * 0.0045) * 0.1
        anelBrilho.scale.set(pulso, pulso, pulso)
      })
    }
  }

  // Moradores chibi posicionados exatamente nas coordenadas do Mapa2D
  for (const npc of mapa.npcs) {
    const chibi = criarPersonagemChibi(npc.id)
    const alturaChao = alturaPiso3D(mapa, npc.x, npc.y)
    chibi.grupo.position.set(centroTileX(npc.x), alturaChao, centroTileZ(npc.y))
    atualizarAnimacaoChibi(chibi, {
      andando: false,
      direcao: npc.direcao,
      tempoMs: 0,
      dtSec: 0,
      giroInstantaneo: true,
    })
    grupo.add(chibi.grupo)
    npcs.set(npc.id, chibi)
  }

  return {
    mapa,
    grupo,
    npcs,
    malaGrupo,
    placasGrupos,
    portaisGrupos,
    definirVisibilidadeMala: (mostrar: boolean) => {
      if (malaGrupo) malaGrupo.visible = mostrar
    },
    atualizarAnimacao: (tempoMs: number, dtSec: number) => {
      for (const fn of animadores) fn(tempoMs, dtSec)
      for (const npc of mapa.npcs) {
        const chibi = npcs.get(npc.id)
        if (chibi) {
          atualizarAnimacaoChibi(chibi, {
            andando: false,
            direcao: npc.direcao,
            tempoMs,
            dtSec,
          })
        }
      }
    },
    descartar: () => {
      grupo.traverse(obj => {
        if (obj instanceof THREE.InstancedMesh) obj.dispose()
      })
      for (const chibi of npcs.values()) {
        chibi.descartar()
      }
      npcs.clear()
      for (const geo of geometriasCriadas) {
        geo.dispose()
      }
      geometriasCriadas.length = 0
    },
  }
}

// ============================================================================
// EXTERIOR DE DUBLIN (24 × 18 tiles)
// ============================================================================
function construirExteriorDublin(
  mapa: Mapa2D,
  grupo: THREE.Group,
  registrarGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  adicionarMesh: (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    opcoes?: {
      readonly nome?: string
      readonly castShadow?: boolean
      readonly receiveShadow?: boolean
      readonly rx?: number
      readonly ry?: number
      readonly rz?: number
      readonly pai?: THREE.Object3D
    },
  ) => THREE.Mesh,
  placasGrupos: THREE.Object3D[],
  portaisGrupos: THREE.Object3D[],
  animadores: Array<(tempoMs: number, dtSec: number) => void>,
): void {
  const larg = mapa.largura
  const alt = mapa.altura

  // 1) Base de grama saturada estendida para fora da área jogável (diorama sem bordas vazias)
  const margem = 8
  const baseW = larg + margem * 2
  const texGrama = obterTexturaProcedural('grama', 14, 12)
  const matGrama = obterMaterialToon('ext-grama', { color: 0xffffff, map: texGrama })
  // Duas margens: a grama não pode esconder a água abaixo dela.
  for (const [nome, inicio, fim] of [['norte', -margem, 9.5], ['sul', 11.5, alt + margem]] as const) {
    adicionarMesh(registrarGeo(new THREE.BoxGeometry(baseW, 0.5, fim - inicio)),
      matGrama, larg / 2, -0.25, (inicio + fim) / 2, { nome: 'ext-base-grama-' + nome })
  }

  // 2) Calçadas, caminhos de terra suave e ruas pavimentadas via InstancedMesh
  const tilesCalcada = coletarTilesConjunto(
    mapa,
    new Set<TileId>(['calcada', 'banco', 'poste', 'placa', 'barraca', 'porta']),
  )
  const tilesRua = coletarTiles(mapa, 'rua')
  const tilesGrama = coletarTiles(mapa, 'grama')

  // Calçada de pedra quente (y = 0.025) e caminho de terra quente na praça sul/feira
  const calcadaPedra: InstanciaTransform[] = []
  const caminhoTerra: InstanciaTransform[] = []
  for (const t of tilesCalcada) {
    const pertoPracaSul = t.y >= 15 && t.x >= 8 && t.x <= 15
    const pertoFeira = t.y === 3 && t.x >= 14 && t.x <= 18
    if (pertoPracaSul || pertoFeira) {
      caminhoTerra.push({ x: centroTileX(t.x), y: 0.018, z: centroTileZ(t.y) })
    } else {
      calcadaPedra.push({ x: centroTileX(t.x), y: 0.025, z: centroTileZ(t.y) })
    }
  }

  const geoLaje = registrarGeo(new THREE.BoxGeometry(1, 0.05, 1))
  if (calcadaPedra.length > 0) {
    const matCalcada = obterMaterialToon('ext-calcada', {
      color: 0xffffff,
      map: obterTexturaProcedural('calcada', 1, 1),
    })
    grupo.add(
      preencherInstancedMesh(geoLaje, matCalcada, calcadaPedra, {
        nome: 'ext-calcadas-inst',
        receiveShadow: true,
      }),
    )
  }
  if (caminhoTerra.length > 0) {
    const matTerra = obterMaterialToon('ext-terra', {
      color: 0xffffff,
      map: obterTexturaProcedural('terra', 1, 1),
    })
    grupo.add(
      preencherInstancedMesh(geoLaje, matTerra, caminhoTerra, {
        nome: 'ext-caminhos-terra-inst',
        receiveShadow: true,
      }),
    )
  }

  if (tilesRua.length > 0) {
    const geoRua = registrarGeo(new THREE.BoxGeometry(1, 0.02, 1))
    const matRua = obterMaterialToon('ext-rua', {
      color: 0xffffff,
      map: obterTexturaProcedural('rua', 1, 1),
    })
    grupo.add(
      preencherInstancedMesh(
        geoRua,
        matRua,
        tilesRua.map(t => ({ x: centroTileX(t.x), y: 0.008, z: centroTileZ(t.y) })),
        { nome: 'ext-rua-inst', receiveShadow: true },
      ),
    )

    // Meio-fio suave contínuo ao norte (z=6.02) e ao sul (z=7.98) da avenida
    const geoMeioFio = registrarGeo(new THREE.BoxGeometry(larg - 2, 0.07, 0.12))
    const matMeioFio = obterMaterialToon('ext-meio-fio', { color: PALETA_DIORAMA.ruaMeioFio })
    adicionarMesh(geoMeioFio, matMeioFio, larg / 2, 0.035, 6.02, { nome: 'ext-meio-fio-norte' })
    adicionarMesh(geoMeioFio, matMeioFio, larg / 2, 0.035, 7.98, { nome: 'ext-meio-fio-sul' })
  }

  // 3) Rio Liffey (animado com faixas de brilho), muros de cais e Ha'penny Bridge
  const geoCanal = registrarGeo(new THREE.BoxGeometry(baseW, 0.25, 2.55))
  const matCanalFundo = obterMaterialToon('ext-rio-fundo', { color: PALETA_DIORAMA.aguaFundo })
  adicionarMesh(geoCanal, matCanalFundo, larg / 2, -0.18, 10.5, { nome: 'ext-rio-leito' })

  const texAgua = obterTexturaProcedural('agua', 10, 2)
  const geoAgua = registrarGeo(new THREE.PlaneGeometry(baseW, 2.35))
  geoAgua.rotateX(-Math.PI / 2)
  const matAgua = obterMaterialStandard('ext-rio-agua', {
    color: 0xffffff,
    map: texAgua,
    roughness: 0.22,
    metalness: 0.12,
    transparent: true,
    opacity: 0.92,
  })
  adicionarMesh(geoAgua, matAgua, larg / 2, -0.05, 10.5, { nome: 'ext-rio-superficie' })

  // Faixas sutis de brilho sobre o rio Liffey
  const geoFaixaBrilho = registrarGeo(new THREE.PlaneGeometry(larg + 4, 0.14))
  geoFaixaBrilho.rotateX(-Math.PI / 2)
  const matBrilhoAgua = obterMaterialBasico('ext-rio-espuma', {
    color: PALETA_DIORAMA.aguaEspuma,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  })
  const brilhoNorte = adicionarMesh(geoFaixaBrilho, matBrilhoAgua, larg / 2, -0.03, 9.72, { nome: 'ext-rio-brilho-n' })
  const brilhoSul = adicionarMesh(geoFaixaBrilho, matBrilhoAgua, larg / 2, -0.03, 11.28, { nome: 'ext-rio-brilho-s' })
  animadores.push(tempoMs => {
    texAgua.offset.x = (tempoMs * 0.00018) % 1
    texAgua.offset.y = Math.sin(tempoMs * 0.0012) * 0.04
    const ond = Math.sin(tempoMs * 0.003) * 0.06
    brilhoNorte.position.z = 9.72 + ond
    brilhoSul.position.z = 11.28 - ond
  })

  // Muros de granito do cais via InstancedMesh
  const tilesMuroCais = coletarTiles(mapa, 'muro-cais')
  if (tilesMuroCais.length > 0) {
    const geoMuro = registrarGeo(new THREE.BoxGeometry(1, 0.52, 0.88))
    const matMuro = obterMaterialToon('ext-muro-cais', { color: PALETA_DIORAMA.muroCais })
    grupo.add(
      preencherInstancedMesh(
        geoMuro,
        matMuro,
        tilesMuroCais.map(t => ({ x: centroTileX(t.x), y: 0.24, z: centroTileZ(t.y) })),
        { nome: 'ext-muros-cais-inst', castShadow: true, receiveShadow: true },
      ),
    )
    const geoCapa = registrarGeo(new THREE.BoxGeometry(1, 0.1, 0.96))
    const matCapa = obterMaterialToon('ext-muro-cais-topo', { color: PALETA_DIORAMA.muroCaisTopo })
    grupo.add(
      preencherInstancedMesh(
        geoCapa,
        matCapa,
        tilesMuroCais.map(t => ({ x: centroTileX(t.x), y: 0.53, z: centroTileZ(t.y) })),
        { nome: 'ext-muros-cais-capa-inst', castShadow: true, receiveShadow: true },
      ),
    )
  }

  // Ha'penny Bridge (x = 10..12, y = 9..11) com arcos brancos icônicos e lanterna central
  const grupoPonte = new THREE.Group()
  grupoPonte.name = 'ext-hapenny-bridge'
  const matPontePiso = obterMaterialToon('ext-ponte-piso', {
    color: PALETA_DIORAMA.pontePiso,
    map: obterTexturaProcedural('calcada', 3, 3),
  })
  const matPonteFerro = obterMaterialToon('ext-ponte-ferro', { color: PALETA_DIORAMA.ponteFerro })
  const matLuzQuente = obterMaterialStandard('ext-luz-quente', {
    color: PALETA_DIORAMA.posteLuz,
    emissive: PALETA_DIORAMA.posteLuz,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  })

  const geoTabuleiro = registrarGeo(new THREE.BoxGeometry(3, 0.16, 3))
  adicionarMesh(geoTabuleiro, matPontePiso, 11.5, 0.04, 10.5, {
    nome: 'ext-ponte-deck',
    castShadow: true,
    pai: grupoPonte,
  })

  // Dois guarda-corpos em arco branco característico da Ha'penny Bridge
  const geoArcoPonte = registrarGeo(new THREE.TorusGeometry(1.48, 0.075, 7, 16, Math.PI))
  geoArcoPonte.rotateY(Math.PI / 2)
  adicionarMesh(geoArcoPonte, matPonteFerro, 10.04, 0.12, 10.5, {
    nome: 'ext-ponte-arco-oeste',
    castShadow: true,
    pai: grupoPonte,
  })
  adicionarMesh(geoArcoPonte, matPonteFerro, 12.96, 0.12, 10.5, {
    nome: 'ext-ponte-arco-leste',
    castShadow: true,
    pai: grupoPonte,
  })

  // Arco transversal central com lanterna da ponte
  const geoArcoTopo = registrarGeo(new THREE.TorusGeometry(1.48, 0.055, 6, 14, Math.PI))
  adicionarMesh(geoArcoTopo, matPonteFerro, 11.5, 1.56, 10.5, {
    nome: 'ext-ponte-arco-lanterna',
    castShadow: true,
    pai: grupoPonte,
  })
  const geoLanternaPonte = registrarGeo(new THREE.SphereGeometry(0.14, 10, 8))
  adicionarMesh(geoLanternaPonte, matLuzQuente, 11.5, 3.04, 10.5, {
    nome: 'ext-ponte-lanterna',
    pai: grupoPonte,
  })
  grupo.add(grupoPonte)

  // 4) Quatro marcos arquitetônicos estilizados de Dublin com telhados inclinados, janelas e portas
  const texTijolo = obterTexturaProcedural('tijolo', 4, 2)
  const texTelha = obterTexturaProcedural('telha', 5, 2)
  const matTijoloEstacao = obterMaterialToon('ext-estacao-parede', {
    color: 0xf4c8b4,
    map: texTijolo,
  })
  const matTelhadoEstacao = obterMaterialToon('ext-estacao-telhado', {
    color: PALETA_DIORAMA.telhadoEstacao,
    map: texTelha,
  })
  const matParedePub = obterMaterialToon('ext-pub-parede', { color: PALETA_DIORAMA.paredePub })
  const matTelhadoPub = obterMaterialToon('ext-pub-telhado', {
    color: PALETA_DIORAMA.telhadoPub,
    map: texTelha,
  })
  const matParedeGeorgiana = obterMaterialToon('ext-georgiana-parede', {
    color: 0xffd7c8,
    map: texTijolo,
  })
  const matTelhadoGeorgiano = obterMaterialToon('ext-georgiana-telhado', {
    color: PALETA_DIORAMA.telhadoGeorgiano,
    map: texTelha,
  })
  const matCreme = obterMaterialToon('ext-moldura-creme', { color: PALETA_DIORAMA.molduraCreme })
  const matPorta = obterMaterialToon('ext-porta-madeira', { color: PALETA_DIORAMA.portaMadeira })
  const matPortaBrilho = obterMaterialStandard('ext-porta-brilho', {
    color: PALETA_DIORAMA.janelaLuz,
    emissive: PALETA_DIORAMA.janelaLuzSuave,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  })
  const matOuro = obterMaterialStandard('ext-detalhe-ouro', {
    color: PALETA_DIORAMA.malaLatao,
    roughness: 0.28,
    metalness: 0.65,
  })

  // 4a) Connolly Station (NO: x = 1..7, y = 0..3 -> largura 7, prof 3.8)
  const gConnolly = new THREE.Group()
  gConnolly.name = 'predio-connolly-station'
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(7.0, 2.35, 3.6)), matTijoloEstacao, 4.5, 1.18, 2.0, {
    castShadow: true,
    pai: gConnolly,
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(7.24, 0.16, 3.84)), matCreme, 4.5, 2.38, 2.0, {
    castShadow: true,
    pai: gConnolly,
  })
  adicionarMesh(registrarGeo(criarGeometriaTelhadoDuasAguas(7.35, 4.05, 1.45)), matTelhadoEstacao, 4.5, 2.46, 2.0, {
    castShadow: true,
    pai: gConnolly,
  })
  // Frontão central com relógio da estação sobre a entrada (x=4.5, z=3.85)
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(1.9, 2.75, 0.42)), matCreme, 4.5, 1.38, 3.72, {
    castShadow: true,
    pai: gConnolly,
  })
  const geoRelogio = registrarGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 14))
  geoRelogio.rotateX(Math.PI / 2)
  adicionarMesh(geoRelogio, matOuro, 4.5, 2.35, 3.94, { pai: gConnolly })
  const geoMostrador = registrarGeo(new THREE.CircleGeometry(0.29, 14))
  adicionarMesh(geoMostrador, matPortaBrilho, 4.5, 2.35, 3.99, { pai: gConnolly })
  const matPonteiro = obterMaterialToon('ext-relogio-ponteiro', { color: PALETA_DIORAMA.posteFerro })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(0.04, 0.2, 0.02)), matPonteiro, 4.5, 2.42, 4.01, { pai: gConnolly })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(0.16, 0.04, 0.02)), matPonteiro, 4.56, 2.35, 4.01, { pai: gConnolly })
  grupo.add(gConnolly)

  // 4b) Casario Georgiano Norte (NE: x = 11..20, y = 0..2 -> acima da Moore Street)
  const gTerraNorte = new THREE.Group()
  gTerraNorte.name = 'predio-casario-norte'
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(10.0, 2.2, 2.65)), matParedeGeorgiana, 16.0, 1.1, 1.45, {
    castShadow: true,
    pai: gTerraNorte,
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(10.22, 0.15, 2.86)), matCreme, 16.0, 2.22, 1.45, {
    castShadow: true,
    pai: gTerraNorte,
  })
  adicionarMesh(registrarGeo(criarGeometriaTelhadoDuasAguas(10.35, 3.05, 1.25)), matTelhadoGeorgiano, 16.0, 2.3, 1.45, {
    castShadow: true,
    pai: gTerraNorte,
  })
  // Chaminés georgianas simpáticas
  const geoChamine = registrarGeo(new THREE.BoxGeometry(0.45, 0.72, 0.45))
  adicionarMesh(geoChamine, matParedeGeorgiana, 13.0, 3.35, 1.15, { castShadow: true, pai: gTerraNorte })
  adicionarMesh(geoChamine, matParedeGeorgiana, 19.0, 3.35, 1.15, { castShadow: true, pai: gTerraNorte })
  grupo.add(gTerraNorte)

  // 4c) The Liffey Lantern (SO: x = 2..8, y = 13..14 -> fachada verde, toldo e lanterna!)
  const gLantern = new THREE.Group()
  gLantern.name = 'predio-liffey-lantern'
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(7.0, 2.05, 1.82)), matParedePub, 5.5, 1.03, 13.92, {
    castShadow: true,
    pai: gLantern,
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(7.24, 0.15, 2.04)), matCreme, 5.5, 2.08, 13.92, {
    castShadow: true,
    pai: gLantern,
  })
  adicionarMesh(registrarGeo(criarGeometriaTelhadoDuasAguas(7.36, 2.28, 1.28)), matTelhadoPub, 5.5, 2.15, 13.92, {
    castShadow: true,
    pai: gLantern,
  })
  // Toldo listrado sobre a entrada da The Liffey Lantern (5, 14) + lanterna dourada pendente
  const matToldoVerde = obterMaterialToon('ext-toldo-verde', { color: PALETA_DIORAMA.toldoVerde })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(2.1, 0.12, 0.7)), matToldoVerde, 5.5, 1.48, 15.05, {
    castShadow: true,
    rx: 0.24,
    pai: gLantern,
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(0.08, 0.08, 0.42)), obterMaterialToon('ext-suporte-lanterna', { color: PALETA_DIORAMA.posteFerro }), 5.5, 1.84, 14.98, {
    pai: gLantern,
  })
  adicionarMesh(registrarGeo(new THREE.SphereGeometry(0.15, 10, 8)), matLuzQuente, 5.5, 1.72, 15.18, {
    nome: 'ext-lanterna-pub',
    pai: gLantern,
  })
  grupo.add(gLantern)

  // 4d) Merrion Bookshop & Esquina Georgiana (SE: x = 15..21, y = 13..14)
  const gMerrion = new THREE.Group()
  gMerrion.name = 'predio-merrion-bookshop'
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(7.0, 2.1, 1.82)), matParedeGeorgiana, 18.5, 1.05, 13.92, {
    castShadow: true,
    pai: gMerrion,
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(7.24, 0.15, 2.04)), matCreme, 18.5, 2.12, 13.92, {
    castShadow: true,
    pai: gMerrion,
  })
  adicionarMesh(registrarGeo(criarGeometriaTelhadoDuasAguas(7.36, 2.28, 1.25)), matTelhadoGeorgiano, 18.5, 2.2, 13.92, {
    castShadow: true,
    pai: gMerrion,
  })
  // Faixa de fachada creme da livraria
  const matToldoAzul = obterMaterialToon('ext-toldo-azul', { color: PALETA_DIORAMA.toldoAzul })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(2.4, 0.12, 0.62)), matToldoAzul, 18.5, 1.48, 15.0, {
    castShadow: true,
    rx: 0.22,
    pai: gMerrion,
  })
  grupo.add(gMerrion)

  // 4e) Janelas iluminadas em InstancedMesh (dirigidas pelos tiles 'janela' do Mapa2D)
  const tilesJanela = coletarTiles(mapa, 'janela')
  const janelasInst: InstanciaTransform[] = []
  for (const j of tilesJanela) {
    // Determina a face sul visível da parede do prédio correspondente sem sobreposição vertical
    const zFace = j.y <= 3 ? (j.x <= 7 ? 3.84 : 2.82) : 14.87
    const yJanela = j.y === 1 || j.y === 2 ? 1.72 : 0.88
    janelasInst.push({ x: centroTileX(j.x), y: yJanela, z: zFace })
  }
  if (janelasInst.length > 0) {
    const geoMolduraJan = registrarGeo(new THREE.BoxGeometry(0.68, 0.72, 0.1))
    const geoVidroJan = registrarGeo(new THREE.BoxGeometry(0.52, 0.56, 0.12))
    const matVidroJan = obterMaterialStandard('ext-janela-luz', {
      color: PALETA_DIORAMA.janelaLuz,
      emissive: PALETA_DIORAMA.janelaLuzSuave,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    })
    grupo.add(
      preencherInstancedMesh(geoMolduraJan, matCreme, janelasInst, {
        nome: 'ext-janelas-moldura-inst',
      }),
    )
    grupo.add(
      preencherInstancedMesh(geoVidroJan, matVidroJan, janelasInst, {
        nome: 'ext-janelas-vidro-inst',
      }),
    )
  }

  // 4f) Portas destacadas dos portais (dirigidas por mapa.portais)
  const geoMolduraPorta = registrarGeo(new THREE.BoxGeometry(0.96, 1.32, 0.16))
  const geoFolhaPorta = registrarGeo(new THREE.BoxGeometry(0.74, 1.16, 0.2))
  const geoSoleira = registrarGeo(new THREE.BoxGeometry(1.06, 0.08, 0.56))
  for (const portal of mapa.portais) {
    const gPortal = new THREE.Group()
    gPortal.name = `portal-${portal.id}`
    const zPorta = portal.y === 3 ? 3.88 : 14.86
    adicionarMesh(geoMolduraPorta, matCreme, centroTileX(portal.x), 0.68, zPorta, { pai: gPortal })
    adicionarMesh(geoFolhaPorta, matPorta, centroTileX(portal.x), 0.62, zPorta + 0.02, { pai: gPortal })
    adicionarMesh(geoSoleira, matPortaBrilho, centroTileX(portal.x), 0.06, zPorta + 0.26, { pai: gPortal })
    grupo.add(gPortal)
    portaisGrupos.push(gPortal)
  }

  // 5) Barracas listradas da Moore Street Market (tiles 'barraca')
  const tilesBarraca = coletarTiles(mapa, 'barraca')
  if (tilesBarraca.length > 0) {
    const coresToldo = [
      PALETA_DIORAMA.toldoVermelho,
      PALETA_DIORAMA.toldoVerde,
      PALETA_DIORAMA.toldoAmarelo,
    ]
    const geoBalcaoFeira = registrarGeo(new THREE.BoxGeometry(0.92, 0.62, 0.68))
    const matMadeiraFeira = obterMaterialToon('ext-feira-madeira', { color: PALETA_DIORAMA.bancoMadeira })
    grupo.add(
      preencherInstancedMesh(
        geoBalcaoFeira,
        matMadeiraFeira,
        tilesBarraca.map(t => ({ x: centroTileX(t.x), y: 0.32, z: centroTileZ(t.y) })),
        { nome: 'ext-barracas-base-inst', castShadow: true },
      ),
    )

    const geoToldoFeira = registrarGeo(new THREE.BoxGeometry(0.98, 0.12, 0.92))
    const matToldoInst = obterMaterialToon('ext-feira-toldo-inst', { color: 0xffffff })
    const meshToldos = preencherInstancedMesh(
      geoToldoFeira,
      matToldoInst,
      tilesBarraca.map((t, idx) => ({
        x: centroTileX(t.x),
        y: 1.24,
        z: centroTileZ(t.y) + 0.05,
        cor: coresToldo[idx % coresToldo.length],
      })),
      { nome: 'ext-barracas-toldo-inst', castShadow: true },
    )
    grupo.add(meshToldos)

    // Estacas das barracas + caixotes coloridos de legumes/pão
    const geoEstaca = registrarGeo(new THREE.CylinderGeometry(0.035, 0.035, 1.22, 6))
    const estacas: InstanciaTransform[] = []
    const produtos: InstanciaTransform[] = []
    const coresProd = [0xe85a4f, 0x61b84c, 0xf2be3f, 0xd99b52]
    for (let i = 0; i < tilesBarraca.length; i++) {
      const t = tilesBarraca[i]
      const cx = centroTileX(t.x)
      const cz = centroTileZ(t.y)
      estacas.push({ x: cx - 0.4, y: 0.61, z: cz - 0.28 })
      estacas.push({ x: cx + 0.4, y: 0.61, z: cz - 0.28 })
      produtos.push({ x: cx - 0.2, y: 0.68, z: cz + 0.04, cor: coresProd[i % coresProd.length] })
      produtos.push({ x: cx + 0.2, y: 0.68, z: cz + 0.04, cor: coresProd[(i + 2) % coresProd.length] })
    }
    grupo.add(preencherInstancedMesh(geoEstaca, matMadeiraFeira, estacas, { nome: 'ext-barracas-estacas-inst' }))
    const geoProd = registrarGeo(new THREE.SphereGeometry(0.14, 7, 5))
    grupo.add(
      preencherInstancedMesh(geoProd, obterMaterialToon('ext-feira-prod-inst', { color: 0xffffff }), produtos, {
        nome: 'ext-barracas-produtos-inst',
      }),
    )
  }

  // 6) Árvores/pinheiros estilizados e arredondados em camadas (InstancedMesh!)
  const tilesArvore = coletarTiles(mapa, 'arvore')
  const posicoesArvores: Array<{ x: number; z: number; escala: number }> = tilesArvore.map(t => ({
    x: centroTileX(t.x),
    z: centroTileZ(t.y),
    escala: 0.92 + hashDet(t.x, t.y, 2) * 0.22,
  }))
  // Fileira de moldura arborizada fora da grade para profundidade visual do diorama
  for (let gx = -2; gx <= larg + 1; gx += 3) {
    posicoesArvores.push({ x: gx + 0.5, z: -1.4, escala: 1.05 })
    posicoesArvores.push({ x: gx + 0.5, z: alt + 1.1, escala: 1.08 })
  }
  for (let gy = 0; gy < alt; gy += 3) {
    if (gy >= 9 && gy <= 11) continue
    posicoesArvores.push({ x: -1.3, z: gy + 0.5, escala: 1.02 })
    posicoesArvores.push({ x: larg + 1.3, z: gy + 0.5, escala: 1.02 })
  }

  const geoTronco = registrarGeo(new THREE.CylinderGeometry(0.12, 0.17, 0.48, 6, 1, true))
  const geoCopa1 = registrarGeo(new THREE.SphereGeometry(0.47, 7, 5))
  geoCopa1.scale(1.0, 0.78, 1.0)
  const geoCopa2 = registrarGeo(new THREE.SphereGeometry(0.37, 7, 4))
  geoCopa2.scale(1.0, 0.82, 1.0)
  const geoCopa3 = registrarGeo(new THREE.SphereGeometry(0.24, 6, 4))

  const matTronco = obterMaterialToon('ext-arvore-tronco', { color: PALETA_DIORAMA.tronco })
  const matCopa1 = obterMaterialToon('ext-arvore-copa1', { color: 0xffffff })
  const matCopa2 = obterMaterialToon('ext-arvore-copa2', { color: 0xffffff })
  const matCopa3 = obterMaterialToon('ext-arvore-copa3', { color: 0xffffff })

  const tonsBase = [PALETA_DIORAMA.folhagemPinheiro1, 0x267e41, 0x32944c]
  const tonsMeio = [PALETA_DIORAMA.folhagemPinheiro2, 0x389c4e, 0x47b25a]
  const tonsTopo = [PALETA_DIORAMA.folhagemPinheiro3, 0x52ba5b, 0x6ad06b]

  grupo.add(
    preencherInstancedMesh(
      geoTronco,
      matTronco,
      posicoesArvores.map(a => ({ x: a.x, y: 0.24 * a.escala, z: a.z, sx: a.escala, sy: a.escala, sz: a.escala })),
      { nome: 'ext-arvores-troncos-inst', castShadow: true },
    ),
  )
  grupo.add(
    preencherInstancedMesh(
      geoCopa1,
      matCopa1,
      posicoesArvores.map((a, idx) => ({
        x: a.x,
        y: 0.7 * a.escala,
        z: a.z,
        sx: a.escala,
        sy: a.escala,
        sz: a.escala,
        cor: tonsBase[idx % tonsBase.length],
      })),
      { nome: 'ext-arvores-copa1-inst', castShadow: true },
    ),
  )
  grupo.add(
    preencherInstancedMesh(
      geoCopa2,
      matCopa2,
      posicoesArvores.map((a, idx) => ({
        x: a.x,
        y: 1.12 * a.escala,
        z: a.z,
        sx: a.escala,
        sy: a.escala,
        sz: a.escala,
        cor: tonsMeio[idx % tonsMeio.length],
      })),
      { nome: 'ext-arvores-copa2-inst', castShadow: true },
    ),
  )
  grupo.add(
    preencherInstancedMesh(
      geoCopa3,
      matCopa3,
      posicoesArvores.map((a, idx) => ({
        x: a.x,
        y: 1.46 * a.escala,
        z: a.z,
        sx: a.escala,
        sy: a.escala,
        sz: a.escala,
        cor: tonsTopo[idx % tonsTopo.length],
      })),
      { nome: 'ext-arvores-copa3-inst', castShadow: true },
    ),
  )

  // 7) Flores coloridas (amarelas, brancas, rosas, azuis) e tufos de grama em InstancedMesh
  const coresFlores = [
    PALETA_DIORAMA.florAmarela,
    PALETA_DIORAMA.florBranca,
    PALETA_DIORAMA.florRosa,
    PALETA_DIORAMA.florAzul,
  ]
  const floresInst: InstanciaTransform[] = []
  const miolosInst: InstanciaTransform[] = []
  const tufosInst: InstanciaTransform[] = []

  const semearFloresNoTile = (tx: number, ty: number, qtdFlores: number, qtdTufos: number) => {
    for (let k = 0; k < qtdFlores; k++) {
      const fx = tx + 0.16 + hashDet(tx, ty, 10 + k * 2) * 0.68
      const fz = ty + 0.16 + hashDet(tx, ty, 11 + k * 2) * 0.68
      const esc = 0.8 + hashDet(tx, ty, 30 + k) * 0.45
      const cor = coresFlores[(tx + ty + k) % coresFlores.length]
      floresInst.push({ x: fx, y: 0.055, z: fz, sx: esc, sy: esc, sz: esc, cor })
      miolosInst.push({ x: fx, y: 0.078, z: fz, sx: esc, sy: esc, sz: esc })
    }
    for (let t = 0; t < qtdTufos; t++) {
      const gx = tx + 0.15 + hashDet(tx, ty, 50 + t * 2) * 0.7
      const gz = ty + 0.15 + hashDet(tx, ty, 51 + t * 2) * 0.7
      const ry = hashDet(tx, ty, 70 + t) * Math.PI
      tufosInst.push({ x: gx, y: 0.08, z: gz, ry })
    }
  }

  for (const g of tilesGrama) {
    semearFloresNoTile(g.x, g.y, 4, 3)
  }
  // Flores extras nas margens gramadas ao redor do diorama
  for (let bx = 1; bx < larg - 1; bx += 2) {
    semearFloresNoTile(bx, -1, 2, 2)
    semearFloresNoTile(bx, alt, 2, 2)
  }

  if (floresInst.length > 0) {
    const geoFlor = registrarGeo(new THREE.CircleGeometry(0.105, 5))
    geoFlor.rotateX(-Math.PI / 2)
    const matFlor = obterMaterialToon('ext-flores-petalas-inst', { color: 0xffffff })
    grupo.add(preencherInstancedMesh(geoFlor, matFlor, floresInst, { nome: 'ext-flores-inst' }))

    const geoMiolo = registrarGeo(new THREE.ConeGeometry(0.042, 0.045, 5, 1, true))
    const matMiolo = obterMaterialToon('ext-flores-miolo-inst', { color: 0xffc830 })
    grupo.add(preencherInstancedMesh(geoMiolo, matMiolo, miolosInst, { nome: 'ext-flores-miolo-inst' }))
  }

  if (tufosInst.length > 0) {
    const geoTufo = registrarGeo(new THREE.ConeGeometry(0.075, 0.18, 4))
    const matTufo = obterMaterialToon('ext-tufos-grama-inst', { color: PALETA_DIORAMA.gramaClara })
    grupo.add(preencherInstancedMesh(geoTufo, matTufo, tufosInst, { nome: 'ext-tufos-grama-inst' }))
  }

  // 8) Bancos de madeira, postes de ferro com brilho quente e placas de madeira via InstancedMesh
  const tilesBanco = coletarTiles(mapa, 'banco')
  if (tilesBanco.length > 0) {
    const geoAssento = registrarGeo(new THREE.BoxGeometry(0.84, 0.1, 0.36))
    const geoEncosto = registrarGeo(new THREE.BoxGeometry(0.84, 0.28, 0.08))
    const matBanco = obterMaterialToon('ext-banco-madeira', { color: PALETA_DIORAMA.bancoMadeira })
    grupo.add(
      preencherInstancedMesh(
        geoAssento,
        matBanco,
        tilesBanco.map(b => ({ x: centroTileX(b.x), y: 0.3, z: centroTileZ(b.y) })),
        { nome: 'ext-bancos-assento-inst', castShadow: true },
      ),
    )
    grupo.add(
      preencherInstancedMesh(
        geoEncosto,
        matBanco,
        tilesBanco.map(b => ({ x: centroTileX(b.x), y: 0.48, z: centroTileZ(b.y) - 0.14 })),
        { nome: 'ext-bancos-encosto-inst', castShadow: true },
      ),
    )
  }

  const tilesPoste = coletarTiles(mapa, 'poste')
  if (tilesPoste.length > 0) {
    const geoHaste = registrarGeo(new THREE.CylinderGeometry(0.055, 0.09, 1.85, 7))
    const geoGlobo = registrarGeo(new THREE.SphereGeometry(0.16, 8, 6))
    const matPoste = obterMaterialToon('ext-poste-ferro', { color: PALETA_DIORAMA.posteFerro })
    grupo.add(
      preencherInstancedMesh(
        geoHaste,
        matPoste,
        tilesPoste.map(p => ({ x: centroTileX(p.x), y: 0.94, z: centroTileZ(p.y) })),
        { nome: 'ext-postes-haste-inst', castShadow: true },
      ),
    )
    grupo.add(
      preencherInstancedMesh(
        geoGlobo,
        matLuzQuente,
        tilesPoste.map(p => ({ x: centroTileX(p.x), y: 1.94, z: centroTileZ(p.y) })),
        { nome: 'ext-postes-luz-inst' },
      ),
    )
  }

  // Placas de madeira (dirigidas por mapa.placas)
  const geoHastePlaca = registrarGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.68, 6))
  const geoQuadroPlaca = registrarGeo(new THREE.BoxGeometry(0.72, 0.44, 0.09))
  const matHastePlaca = obterMaterialToon('ext-placa-haste', { color: PALETA_DIORAMA.placaMadeira })
  const matQuadroPlaca = obterMaterialToon('ext-placa-quadro', {
    color: 0xffffff,
    map: obterTexturaProcedural('placa-madeira'),
  })
  if (mapa.placas.length > 0) {
    grupo.add(
      preencherInstancedMesh(
        geoHastePlaca,
        matHastePlaca,
        mapa.placas.map(p => ({ x: centroTileX(p.x), y: 0.34, z: centroTileZ(p.y) })),
        { nome: 'ext-placas-haste-inst', castShadow: true },
      ),
    )
    const meshPlacas = preencherInstancedMesh(
      geoQuadroPlaca,
      matQuadroPlaca,
      mapa.placas.map(p => ({ x: centroTileX(p.x), y: 0.78, z: centroTileZ(p.y) })),
      { nome: 'ext-placas-quadro-inst', castShadow: true },
    )
    grupo.add(meshPlacas)
    placasGrupos.push(meshPlacas)
  }

  // 9) Caixa de correio irlandesa verde estilizada (An Post pillar box, em quinas sólidas sem bloquear passagem)
  const gCorreio = new THREE.Group()
  gCorreio.name = 'ext-caixa-correio-irlandesa'
  const matCorreio = obterMaterialToon('ext-caixa-correio', { color: PALETA_DIORAMA.caixaCorreio })
  const geoCorpoCorreio = registrarGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.72, 10))
  const geoTopoCorreio = registrarGeo(new THREE.SphereGeometry(0.19, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2))
  const geoFendaCorreio = registrarGeo(new THREE.BoxGeometry(0.18, 0.06, 0.06))
  // Posicionada junto ao canto da Merrion Bookshop (tile sólido 15,14) voltada para a calçada sul
  adicionarMesh(geoCorpoCorreio, matCorreio, 15.16, 0.38, 14.92, { castShadow: true, pai: gCorreio })
  adicionarMesh(geoTopoCorreio, matCorreio, 15.16, 0.74, 14.92, { castShadow: true, pai: gCorreio })
  adicionarMesh(geoFendaCorreio, matOuro, 15.16, 0.56, 15.1, { pai: gCorreio })
  grupo.add(gCorreio)
}

// ============================================================================
// INTERIOR 1: CONNOLLY STATION (14 × 11 tiles, corte diorama)
// ============================================================================
function construirInteriorConnolly(
  mapa: Mapa2D,
  grupo: THREE.Group,
  registrarGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  adicionarMesh: (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    opcoes?: {
      readonly nome?: string
      readonly castShadow?: boolean
      readonly receiveShadow?: boolean
      readonly rx?: number
      readonly ry?: number
      readonly rz?: number
      readonly pai?: THREE.Object3D
    },
  ) => THREE.Mesh,
  placasGrupos: THREE.Object3D[],
  portaisGrupos: THREE.Object3D[],
): void {
  const larg = mapa.largura
  const alt = mapa.altura

  // 1) Piso do saguão (y=4..10) e Plataforma 2 elevada (y=1..3)
  const matSaguao = obterMaterialToon('int-connolly-saguao', {
    color: 0xffffff,
    map: obterTexturaProcedural('calcada', 7, 4),
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(larg, 0.24, 7.0)), matSaguao, larg / 2, -0.12, 7.5, {
    nome: 'int-connolly-piso-saguao',
    receiveShadow: true,
  })

  const matPlataforma = obterMaterialToon('int-connolly-plataforma', {
    color: 0xffffff,
    map: obterTexturaProcedural('plataforma', 7, 2),
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(larg, 0.3, 3.0)), matPlataforma, larg / 2, -0.1, 2.5, {
    nome: 'int-connolly-plataforma-2',
    receiveShadow: true,
  })

  // Faixa amarela de segurança da Plataforma 2 junto ao trilho
  const matFaixaAmarela = obterMaterialToon('int-connolly-faixa-amarela', {
    color: PALETA_DIORAMA.faixaAmarela,
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(larg - 2, 0.02, 0.16)), matFaixaAmarela, larg / 2, 0.06, 1.12, {
    nome: 'int-connolly-faixa-seguranca',
  })

  // 2) Trilhos da Plataforma 2 (y=0) com brita, dormentes em InstancedMesh e trilhos de aço
  const matBrita = obterMaterialToon('int-connolly-brita', { color: PALETA_DIORAMA.trilhoBrita })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(larg, 0.22, 1.04)), matBrita, larg / 2, -0.16, 0.5, {
    nome: 'int-connolly-brita',
  })

  const dormentes: InstanciaTransform[] = []
  for (let x = 0.4; x < larg; x += 0.65) {
    dormentes.push({ x, y: -0.02, z: 0.5 })
  }
  const geoDormente = registrarGeo(new THREE.BoxGeometry(0.18, 0.06, 0.78))
  const matDormente = obterMaterialToon('int-connolly-dormente', { color: PALETA_DIORAMA.trilhoDormente })
  grupo.add(preencherInstancedMesh(geoDormente, matDormente, dormentes, { nome: 'int-connolly-dormentes-inst' }))

  const geoTrilho = registrarGeo(new THREE.BoxGeometry(larg, 0.07, 0.07))
  const matTrilho = obterMaterialStandard('int-connolly-trilho', {
    color: PALETA_DIORAMA.trilhoAco,
    roughness: 0.3,
    metalness: 0.75,
  })
  adicionarMesh(geoTrilho, matTrilho, larg / 2, 0.03, 0.26, { nome: 'int-connolly-trilho-norte' })
  adicionarMesh(geoTrilho, matTrilho, larg / 2, 0.03, 0.74, { nome: 'int-connolly-trilho-sul' })

  // 3) Paredes em corte diorama: fundo atrás dos trilhos e laterais erguidas; frente (y=10) ABERTA!
  const matParede = obterMaterialToon('int-connolly-parede', { color: PALETA_DIORAMA.paredeInterior })
  const matTijoloFundo = obterMaterialToon('int-connolly-fundo', {
    color: 0xf4cab8,
    map: obterTexturaProcedural('tijolo', 6, 2),
  })
  const matRodape = obterMaterialToon('int-connolly-rodape', { color: PALETA_DIORAMA.telhadoEstacao })

  // Parede de fundo atrás dos trilhos (z = -0.15)
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(larg + 0.4, 2.35, 0.3)), matTijoloFundo, larg / 2, 1.15, -0.15, {
    nome: 'int-connolly-parede-fundo',
    castShadow: true,
  })
  // Laterais oeste (x=0.5) e leste (x=13.5) erguidas
  const geoParedeLat = registrarGeo(new THREE.BoxGeometry(0.75, 2.05, alt - 1.1))
  adicionarMesh(geoParedeLat, matParede, 0.48, 1.0, 5.5, { nome: 'int-connolly-parede-oeste', castShadow: true })
  adicionarMesh(geoParedeLat, matParede, larg - 0.48, 1.0, 5.5, { nome: 'int-connolly-parede-leste', castShadow: true })
  // Corte frontal baixo (y=10) alinhado ao portal (6, 10), deixando a frente aberta para a câmera!
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(5.8, 0.16, 0.45)), matRodape, 3.0, 0.08, alt - 0.5, {
    nome: 'int-connolly-corte-sul-esq',
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(6.8, 0.16, 0.45)), matRodape, 10.5, 0.08, alt - 0.5, {
    nome: 'int-connolly-corte-sul-dir',
  })

  // 4) Painel de partidas (x=9..10, y=4)
  const matPainelBase = obterMaterialToon('int-connolly-painel-base', { color: PALETA_DIORAMA.posteFerro })
  const matPainelTela = obterMaterialStandard('int-connolly-painel-tela', {
    color: 0xffffff,
    map: obterTexturaProcedural('painel-partidas'),
    emissive: 0x3b2c12,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  })
  const gPainel = new THREE.Group()
  gPainel.name = 'int-connolly-painel-partidas'
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(1.9, 1.15, 0.28)), matPainelBase, 10.0, 1.02, 4.5, {
    castShadow: true,
    pai: gPainel,
  })
  adicionarMesh(registrarGeo(new THREE.PlaneGeometry(1.72, 0.86)), matPainelTela, 10.0, 1.06, 4.65, {
    pai: gPainel,
  })
  adicionarMesh(registrarGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 6)), matPainelBase, 9.35, 0.27, 4.5, {
    pai: gPainel,
  })
  adicionarMesh(registrarGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 6)), matPainelBase, 10.65, 0.27, 4.5, {
    pai: gPainel,
  })
  grupo.add(gPainel)
  placasGrupos.push(gPainel)

  // Placa da Plataforma 2 em (6, 4)
  const geoHastePlaca = registrarGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.72, 6))
  const geoQuadroPlaca = registrarGeo(new THREE.BoxGeometry(0.76, 0.44, 0.09))
  const gPlaca = new THREE.Group()
  gPlaca.name = 'int-connolly-placa-p2'
  adicionarMesh(geoHastePlaca, obterMaterialToon('int-placa-haste', { color: PALETA_DIORAMA.placaMadeira }), 6.5, 0.36, 4.5, {
    castShadow: true,
    pai: gPlaca,
  })
  adicionarMesh(
    geoQuadroPlaca,
    obterMaterialToon('int-placa-quadro', { color: 0xffffff, map: obterTexturaProcedural('placa-madeira') }),
    6.5,
    0.82,
    4.5,
    { castShadow: true, pai: gPlaca },
  )
  grupo.add(gPlaca)
  placasGrupos.push(gPlaca)

  // 5) Balcão do Ciarán (Achados e Perdidos: x=2..4, y=6)
  const matBalcao = obterMaterialToon('int-connolly-balcao', { color: PALETA_DIORAMA.balcaoMadeira })
  const matBalcaoTampo = obterMaterialToon('int-connolly-balcao-tampo', { color: PALETA_DIORAMA.molduraCreme })
  const matSineta = obterMaterialStandard('int-connolly-sineta', {
    color: PALETA_DIORAMA.malaLatao,
    roughness: 0.2,
    metalness: 0.75,
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(2.96, 0.82, 0.76)), matBalcao, 3.5, 0.41, 6.5, {
    nome: 'int-connolly-balcao-base',
    castShadow: true,
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(3.08, 0.1, 0.88)), matBalcaoTampo, 3.5, 0.86, 6.5, {
    nome: 'int-connolly-balcao-tampo',
    castShadow: true,
  })
  adicionarMesh(registrarGeo(new THREE.SphereGeometry(0.09, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2)), matSineta, 4.1, 0.91, 6.55, {
    nome: 'int-connolly-balcao-sineta',
  })

  // 6) Bancos de espera (tiles 'banco') via InstancedMesh
  const tilesBanco = coletarTiles(mapa, 'banco')
  if (tilesBanco.length > 0) {
    const matBanco = obterMaterialToon('int-connolly-banco', { color: PALETA_DIORAMA.bancoMadeira })
    const geoAssento = registrarGeo(new THREE.BoxGeometry(0.86, 0.12, 0.4))
    const geoEncosto = registrarGeo(new THREE.BoxGeometry(0.86, 0.28, 0.08))
    grupo.add(
      preencherInstancedMesh(
        geoAssento,
        matBanco,
        tilesBanco.map(b => ({ x: centroTileX(b.x), y: 0.34, z: centroTileZ(b.y) })),
        { nome: 'int-connolly-bancos-assento-inst', castShadow: true },
      ),
    )
    grupo.add(
      preencherInstancedMesh(
        geoEncosto,
        matBanco,
        tilesBanco.map(b => ({ x: centroTileX(b.x), y: 0.52, z: centroTileZ(b.y) - 0.16 })),
        { nome: 'int-connolly-bancos-encosto-inst', castShadow: true },
      ),
    )
  }

  // 7) Tapete de saída luminoso (portal em 6, 10)
  for (const portal of mapa.portais) {
    const gSaida = criarTapeteSaida3D(registrarGeo, portal.x, portal.y, portal.id)
    grupo.add(gSaida)
    portaisGrupos.push(gSaida)
  }
}

// ============================================================================
// INTERIOR 2: THE LIFFEY LANTERN (14 × 11 tiles, corte diorama)
// ============================================================================
function construirInteriorLantern(
  mapa: Mapa2D,
  grupo: THREE.Group,
  registrarGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  adicionarMesh: (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    opcoes?: {
      readonly nome?: string
      readonly castShadow?: boolean
      readonly receiveShadow?: boolean
      readonly rx?: number
      readonly ry?: number
      readonly rz?: number
      readonly pai?: THREE.Object3D
    },
  ) => THREE.Mesh,
  placasGrupos: THREE.Object3D[],
  portaisGrupos: THREE.Object3D[],
): void {
  const larg = mapa.largura
  const alt = mapa.altura

  // 1) Assoalho de madeira quente
  const matMadeira = obterMaterialToon('int-lantern-piso', {
    color: 0xffffff,
    map: obterTexturaProcedural('madeira', 7, 6),
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(larg, 0.24, alt)), matMadeira, larg / 2, -0.12, alt / 2, {
    nome: 'int-lantern-piso-madeira',
    receiveShadow: true,
  })

  // 2) Paredes em corte diorama: fundo norte e laterais com rodapé verde-pub; frente (y=10) ABERTA!
  const matParedePubInt = obterMaterialToon('int-lantern-parede', { color: PALETA_DIORAMA.paredeInteriorPub })
  const matRodapePub = obterMaterialToon('int-lantern-rodape', { color: PALETA_DIORAMA.paredePub })
  const matCreme = obterMaterialToon('int-lantern-moldura', { color: PALETA_DIORAMA.molduraCreme })

  adicionarMesh(registrarGeo(new THREE.BoxGeometry(larg, 2.2, 0.48)), matParedePubInt, larg / 2, 1.1, 0.25, {
    nome: 'int-lantern-parede-norte',
    castShadow: true,
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(larg, 0.72, 0.52)), matRodapePub, larg / 2, 0.36, 0.26, {
    nome: 'int-lantern-rodape-norte',
  })

  const geoParedeLat = registrarGeo(new THREE.BoxGeometry(0.75, 2.0, alt - 1.1))
  adicionarMesh(geoParedeLat, matParedePubInt, 0.48, 1.0, 5.5, { nome: 'int-lantern-parede-oeste', castShadow: true })
  adicionarMesh(geoParedeLat, matParedePubInt, larg - 0.48, 1.0, 5.5, { nome: 'int-lantern-parede-leste', castShadow: true })

  // Corte frontal baixo (y=10) alinhado ao portal (6, 10) sem obstruir câmera
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(5.8, 0.16, 0.45)), matRodapePub, 3.0, 0.08, alt - 0.5, {
    nome: 'int-lantern-corte-sul-esq',
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(6.8, 0.16, 0.45)), matRodapePub, 10.5, 0.08, alt - 0.5, {
    nome: 'int-lantern-corte-sul-dir',
  })

  // 3) Janelas ensolaradas (tiles 'janela' em y=0) + manchas suaves de luz solar no assoalho
  const tilesJanela = coletarTiles(mapa, 'janela')
  if (tilesJanela.length > 0) {
    const geoMoldura = registrarGeo(new THREE.BoxGeometry(0.92, 1.0, 0.12))
    const geoVidro = registrarGeo(new THREE.BoxGeometry(0.76, 0.84, 0.15))
    const geoRaioLuz = registrarGeo(new THREE.PlaneGeometry(0.9, 1.7))
    geoRaioLuz.rotateX(-Math.PI / 2)
    const matVidroSol = obterMaterialStandard('int-lantern-janela-sol', {
      color: PALETA_DIORAMA.janelaLuz,
      emissive: PALETA_DIORAMA.janelaLuzSuave,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    })
    const matFeixeSol = obterMaterialBasico('int-lantern-feixe-sol', {
      color: PALETA_DIORAMA.janelaLuz,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
    grupo.add(
      preencherInstancedMesh(
        geoMoldura,
        matCreme,
        tilesJanela.map(j => ({ x: centroTileX(j.x), y: 1.38, z: 0.52 })),
        { nome: 'int-lantern-janelas-moldura-inst' },
      ),
    )
    grupo.add(
      preencherInstancedMesh(
        geoVidro,
        matVidroSol,
        tilesJanela.map(j => ({ x: centroTileX(j.x), y: 1.38, z: 0.54 })),
        { nome: 'int-lantern-janelas-vidro-inst' },
      ),
    )
    grupo.add(
      preencherInstancedMesh(
        geoRaioLuz,
        matFeixeSol,
        tilesJanela.map(j => ({ x: centroTileX(j.x), y: 0.025, z: 1.85 })),
        { nome: 'int-lantern-feixes-sol-inst' },
      ),
    )
  }

  // 4) Prateleiras com livros e bules coloridos em InstancedMesh (tiles 'prateleira')
  const tilesPrateleira = coletarTiles(mapa, 'prateleira')
  if (tilesPrateleira.length > 0) {
    const geoEstante = registrarGeo(new THREE.BoxGeometry(0.94, 1.48, 0.62))
    const matEstante = obterMaterialToon('int-lantern-estante', { color: PALETA_DIORAMA.rodapeMadeira })
    grupo.add(
      preencherInstancedMesh(
        geoEstante,
        matEstante,
        tilesPrateleira.map(p => ({ x: centroTileX(p.x), y: 0.74, z: centroTileZ(p.y) })),
        { nome: 'int-lantern-estantes-inst', castShadow: true },
      ),
    )

    // Livros e bules coloridos nas prateleiras (1 único InstancedMesh com instanceColor)
    const itensPrateleira: InstanciaTransform[] = []
    const coresItens = [0xdc4a42, 0x2ea35e, 0xf2be3f, 0x3b80c9, 0xf4ead5, 0x9b4d8a]
    for (let i = 0; i < tilesPrateleira.length; i++) {
      const p = tilesPrateleira[i]
      const cx = centroTileX(p.x)
      const cz = centroTileZ(p.y) + 0.28
      for (const py of [0.58, 1.08]) {
        for (let k = -1; k <= 1; k++) {
          itensPrateleira.push({
            x: cx + k * 0.24,
            y: py,
            z: cz,
            sx: 0.8 + ((i + k + 3) % 3) * 0.15,
            sy: 0.9 + ((i + k + 2) % 2) * 0.25,
            sz: 0.8,
            cor: coresItens[(i * 3 + k + 6) % coresItens.length],
          })
        }
      }
    }
    const geoItem = registrarGeo(new THREE.BoxGeometry(0.16, 0.24, 0.16))
    const matItem = obterMaterialToon('int-lantern-itens-inst', { color: 0xffffff })
    grupo.add(preencherInstancedMesh(geoItem, matItem, itensPrateleira, { nome: 'int-lantern-livros-bules-inst' }))
  }

  // 5) Balcão da Aoife (x=2..5, y=3)
  const matBalcao = obterMaterialToon('int-lantern-balcao', { color: PALETA_DIORAMA.balcaoMadeira })
  const matBalcaoVerde = obterMaterialToon('int-lantern-balcao-verde', { color: PALETA_DIORAMA.paredePub })
  const matBule = obterMaterialStandard('int-lantern-bule', {
    color: PALETA_DIORAMA.malaLatao,
    roughness: 0.22,
    metalness: 0.72,
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(3.96, 0.84, 0.78)), matBalcaoVerde, 4.0, 0.42, 3.5, {
    nome: 'int-lantern-balcao-base',
    castShadow: true,
  })
  adicionarMesh(registrarGeo(new THREE.BoxGeometry(4.1, 0.12, 0.92)), matBalcao, 4.0, 0.88, 3.5, {
    nome: 'int-lantern-balcao-tampo',
    castShadow: true,
  })
  adicionarMesh(registrarGeo(new THREE.SphereGeometry(0.12, 8, 6)), matBule, 3.3, 1.03, 3.5, {
    nome: 'int-lantern-bule-balcao',
  })

  // 6) Mesas redondas (tiles 'mesa') e bancos (tiles 'banco') via InstancedMesh
  const tilesMesa = coletarTiles(mapa, 'mesa')
  if (tilesMesa.length > 0) {
    const geoPeMesa = registrarGeo(new THREE.CylinderGeometry(0.1, 0.18, 0.64, 8))
    const geoTampoMesa = registrarGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.09, 12))
    const geoXicara = registrarGeo(new THREE.CylinderGeometry(0.065, 0.05, 0.1, 7))
    const matMesa = obterMaterialToon('int-lantern-mesa', { color: PALETA_DIORAMA.bancoMadeira })
    grupo.add(
      preencherInstancedMesh(
        geoPeMesa,
        matMesa,
        tilesMesa.map(m => ({ x: centroTileX(m.x), y: 0.32, z: centroTileZ(m.y) })),
        { nome: 'int-lantern-mesas-pe-inst', castShadow: true },
      ),
    )
    grupo.add(
      preencherInstancedMesh(
        geoTampoMesa,
        matMesa,
        tilesMesa.map(m => ({ x: centroTileX(m.x), y: 0.68, z: centroTileZ(m.y) })),
        { nome: 'int-lantern-mesas-tampo-inst', castShadow: true },
      ),
    )
    grupo.add(
      preencherInstancedMesh(
        geoXicara,
        matCreme,
        tilesMesa.map(m => ({ x: centroTileX(m.x) + 0.12, y: 0.77, z: centroTileZ(m.y) - 0.06 })),
        { nome: 'int-lantern-mesas-xicaras-inst' },
      ),
    )
  }

  const tilesBanco = coletarTiles(mapa, 'banco')
  if (tilesBanco.length > 0) {
    const geoBanco = registrarGeo(new THREE.BoxGeometry(0.76, 0.34, 0.42))
    const matBanco = obterMaterialToon('int-lantern-banco', { color: PALETA_DIORAMA.rodapeMadeira })
    grupo.add(
      preencherInstancedMesh(
        geoBanco,
        matBanco,
        tilesBanco.map(b => ({ x: centroTileX(b.x), y: 0.18, z: centroTileZ(b.y) })),
        { nome: 'int-lantern-bancos-inst', castShadow: true },
      ),
    )
  }

  // 7) Lousa do cardápio (placa em 2, 8)
  for (const placa of mapa.placas) {
    const gLousa = new THREE.Group()
    gLousa.name = `placa-${placa.id}`
    const matLousa = obterMaterialToon('int-lantern-lousa', {
      color: 0xffffff,
      map: obterTexturaProcedural('lousa-pub'),
    })
    adicionarMesh(registrarGeo(new THREE.BoxGeometry(0.76, 0.92, 0.12)), matLousa, centroTileX(placa.x), 0.5, centroTileZ(placa.y), {
      castShadow: true,
      rx: -0.14,
      pai: gLousa,
    })
    grupo.add(gLousa)
    placasGrupos.push(gLousa)
  }

  // 8) Tapete de saída luminoso (portal em 6, 10)
  for (const portal of mapa.portais) {
    const gSaida = criarTapeteSaida3D(registrarGeo, portal.x, portal.y, portal.id)
    grupo.add(gSaida)
    portaisGrupos.push(gSaida)
  }
}

function criarTapeteSaida3D(
  registrarGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  tx: number,
  ty: number,
  id: string,
): THREE.Group {
  const gSaida = new THREE.Group()
  gSaida.name = `portal-${id}`

  const matBorda = obterMaterialToon('int-tapete-borda', { color: PALETA_DIORAMA.tapeteBorda })
  const matCentro = obterMaterialStandard('int-tapete-centro', {
    color: PALETA_DIORAMA.tapete,
    emissive: PALETA_DIORAMA.destaqueToque,
    emissiveIntensity: 0.32,
    roughness: 0.6,
  })

  const base = new THREE.Mesh(registrarGeo(new THREE.BoxGeometry(0.94, 0.05, 0.72)), matBorda)
  base.position.set(centroTileX(tx), 0.025, centroTileZ(ty))
  base.receiveShadow = true

  const miolo = new THREE.Mesh(registrarGeo(new THREE.BoxGeometry(0.74, 0.06, 0.52)), matCentro)
  miolo.position.set(centroTileX(tx), 0.032, centroTileZ(ty))
  miolo.receiveShadow = true

  gSaida.add(base, miolo)
  return gSaida
}
