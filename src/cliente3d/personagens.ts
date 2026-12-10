// Fábrica procedural de personagens chibi 3D e animações para Dublin (/jogo/3d/).
// 100% original (CC0-1.0), proporções estilo diorama chibi (cabeça ~44-48% da altura total),
// silhuetas e paletas distintas para o jogador e os 6 moradores de Dublin.

import * as THREE from 'three'
import type { Direcao, NpcId2D } from '../cliente2d/mapa.ts'
import {
  PALETA_DIORAMA,
  obterMaterialBasico,
  obterMaterialStandard,
  obterMaterialToon,
  obterTexturaBolhaInteracao,
  obterTexturaProcedural,
  obterTexturaRostoChibi,
} from './materiais.ts'

export type PersonagemChibiId = 'jogador' | NpcId2D

export interface PerfilPersonagemChibi {
  readonly id: PersonagemChibiId
  readonly nome: string
  readonly peleHex: string
  readonly peleCor: number
  readonly olhosHex: string
  readonly cabeloCor: number
  readonly cabeloHex: string
  readonly roupaPrincipalCor: number
  readonly roupaDetalheCor: number
  readonly calcaCor: number
  readonly sapatoCor: number
  readonly acessorioCor: number
  readonly sorriso: 'alegre' | 'suave' | 'gentil'
  readonly bigodeHex?: string
  readonly oculos?: boolean
}

export const PERFIS_PERSONAGENS: Readonly<Record<PersonagemChibiId, PerfilPersonagemChibi>> = {
  jogador: {
    id: 'jogador',
    nome: 'Viajante',
    peleHex: '#f8d8bc',
    peleCor: 0xf8d8bc,
    olhosHex: '#256b87',
    cabeloCor: 0x3d2b22,
    cabeloHex: '#3d2b22',
    roupaPrincipalCor: 0x1f7a8c, // jaqueta azul-petróleo
    roupaDetalheCor: 0xf2a93b, // cachecol âmbar
    calcaCor: 0x2e4159,
    sapatoCor: 0x8b5a34,
    acessorioCor: 0xe85d3f, // gorro/boné coral-laranja vibrante
    sorriso: 'alegre',
  },
  ciaran: {
    id: 'ciaran',
    nome: 'Ciarán',
    peleHex: '#f5d2b5',
    peleCor: 0xf5d2b5,
    olhosHex: '#345e4a',
    cabeloCor: 0x8f4a28,
    cabeloHex: '#8f4a28',
    roupaPrincipalCor: 0x213b63, // uniforme ferroviário azul-marinho
    roupaDetalheCor: 0xf0c44b, // faixa/botões dourados
    calcaCor: 0x1b2a44,
    sapatoCor: 0x272a33,
    acessorioCor: 0x1c3255, // quepe ferroviário
    sorriso: 'gentil',
    bigodeHex: '#7d3e20',
  },
  aoife: {
    id: 'aoife',
    nome: 'Aoife',
    peleHex: '#fadcc4',
    peleCor: 0xfadcc4,
    olhosHex: '#2f8a58',
    cabeloCor: 0xc45129, // ruivo vivo + coque
    cabeloHex: '#c45129',
    roupaPrincipalCor: 0xf4e9d3, // blusa creme
    roupaDetalheCor: 0x1f8452, // avental verde de pub
    calcaCor: 0x4a3529,
    sapatoCor: 0x5c3c28,
    acessorioCor: 0x289960,
    sorriso: 'alegre',
  },
  niamh: {
    id: 'niamh',
    nome: 'Niamh',
    peleHex: '#f6d4b8',
    peleCor: 0xf6d4b8,
    olhosHex: '#5a7f3e',
    cabeloCor: 0x6e4728,
    cabeloHex: '#6e4728',
    roupaPrincipalCor: 0xeb9c2d, // cardigã vibrante amarelo-tangerina
    roupaDetalheCor: 0x5cb685, // blusa verde-menta
    calcaCor: 0x455a6e,
    sapatoCor: 0x7c4c2b,
    acessorioCor: 0xc99352, // cesto da feira
    sorriso: 'alegre',
  },
  maeve: {
    id: 'maeve',
    nome: 'Maeve',
    peleHex: '#f7d8c2',
    peleCor: 0xf7d8c2,
    olhosHex: '#4b3b6e',
    cabeloCor: 0x2a1f1d, // cabelo chanel escuro
    cabeloHex: '#2a1f1d',
    roupaPrincipalCor: 0x8d2945, // suéter bordô
    roupaDetalheCor: 0xf7f3ea, // gola branca
    calcaCor: 0x2b3854,
    sapatoCor: 0x3b2a28,
    acessorioCor: 0xe6be53, // óculos redondos dourados
    sorriso: 'suave',
    oculos: true,
  },
  eoin: {
    id: 'eoin',
    nome: 'Eoin',
    peleHex: '#f4d3b8',
    peleCor: 0xf4d3b8,
    olhosHex: '#3c6e8f',
    cabeloCor: 0x7a5436, // cabelo desalinhado
    cabeloHex: '#7a5436',
    roupaPrincipalCor: 0xd8c296, // capa bege de chuva
    roupaDetalheCor: 0x477a58, // suéter musgo por baixo
    calcaCor: 0x3f5f8a,
    sapatoCor: 0x6b472d,
    acessorioCor: 0xc4aa7a,
    sorriso: 'suave',
  },
  seamus: {
    id: 'seamus',
    nome: 'Séamus',
    peleHex: '#f2ccb0',
    peleCor: 0xf2ccb0,
    olhosHex: '#48687a',
    cabeloCor: 0xc8ccd2, // cabelo/barba grisalha
    cabeloHex: '#c8ccd2',
    roupaPrincipalCor: 0x736a4a, // paletó tweed oliva
    roupaDetalheCor: 0xa67542, // colete caramelo
    calcaCor: 0x484336,
    sapatoCor: 0x4e3626,
    acessorioCor: 0x5c533a, // boina irlandesa
    sorriso: 'gentil',
  },
}

export interface PartesChibi {
  readonly corpo: THREE.Group
  readonly cabeca: THREE.Group
  readonly tronco: THREE.Group
  readonly bracoEsq: THREE.Group
  readonly bracoDir: THREE.Group
  readonly pernaEsq: THREE.Group
  readonly pernaDir: THREE.Group
  readonly sombraContato: THREE.Mesh
}

export interface PersonagemChibi3D {
  readonly id: PersonagemChibiId
  readonly perfil: PerfilPersonagemChibi
  readonly grupo: THREE.Group
  readonly partes: PartesChibi
  readonly faseIdle: number
  anguloAtualY: number
  readonly descartar: () => void
}

export interface EstadoAnimacaoChibi {
  readonly andando: boolean
  readonly direcao: Direcao
  readonly tempoMs: number
  readonly dtSec: number
  readonly giroInstantaneo?: boolean
}

export interface ProporcaoChibiMedida {
  readonly alturaTotal: number
  readonly alturaCabeca: number
  readonly razaoCabeca: number
}

export interface MarcadorInteracao3D {
  readonly grupo: THREE.Group
  readonly definirAlvo: (
    ativo: boolean,
    simbolo: '…' | '!' | '?',
    worldX: number,
    worldY: number,
    worldZ: number,
    tempoMs: number,
  ) => void
  readonly descartar: () => void
}

/** Converte a direção lógica da grade 2D no ângulo Y 3D (frente do personagem em +Z = 'sul'). */
export function direcaoParaAnguloY(direcao: Direcao): number {
  switch (direcao) {
    case 'sul':
      return 0
    case 'leste':
      return Math.PI / 2
    case 'norte':
      return Math.PI
    case 'oeste':
      return -Math.PI / 2
  }
}

function normalizarDeltaAngulo(delta: number): number {
  let d = (delta + Math.PI) % (Math.PI * 2)
  if (d < 0) d += Math.PI * 2
  return d - Math.PI
}

function ativarSombras(mesh: THREE.Mesh, cast = true, receive = true): THREE.Mesh {
  mesh.castShadow = cast
  mesh.receiveShadow = receive
  return mesh
}

/**
 * Constrói um personagem chibi 3D completo com cabeça grande (~44-48% da altura),
 * rosto expressivo, roupas/acessórios exclusivos, pivôs de animação e sombra de contato.
 */
export function criarPersonagemChibi(id: PersonagemChibiId): PersonagemChibi3D {
  const perfil = PERFIS_PERSONAGENS[id]
  const geometriasCriadas: THREE.BufferGeometry[] = []
  const registrarGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometriasCriadas.push(geo)
    return geo
  }

  const grupo = new THREE.Group()
  grupo.name = `chibi-${id}`

  // Sombra de contato macia no chão
  const geoSombra = registrarGeo(new THREE.CircleGeometry(0.34, 16))
  geoSombra.rotateX(-Math.PI / 2)
  const matSombra = obterMaterialBasico('chibi-sombra-contato', {
    map: obterTexturaProcedural('sombra-contato'),
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  })
  const sombraContato = new THREE.Mesh(geoSombra, matSombra)
  sombraContato.position.y = 0.015
  sombraContato.name = `chibi-${id}-sombra`
  grupo.add(sombraContato)

  // Raiz animável do corpo (salto ao andar / respiração em idle)
  const corpo = new THREE.Group()
  corpo.name = `chibi-${id}-corpo`
  grupo.add(corpo)

  // Materiais compartilhados por perfil
  const matPele = obterMaterialToon(`chibi-pele-${id}`, { color: perfil.peleCor })
  const matRoupa = obterMaterialToon(`chibi-roupa-${id}`, { color: perfil.roupaPrincipalCor })
  const matDetalhe = obterMaterialToon(`chibi-detalhe-${id}`, { color: perfil.roupaDetalheCor })
  const matCalca = obterMaterialToon(`chibi-calca-${id}`, { color: perfil.calcaCor })
  const matSapato = obterMaterialToon(`chibi-sapato-${id}`, { color: perfil.sapatoCor })
  const matCabelo = obterMaterialToon(`chibi-cabelo-${id}`, { color: perfil.cabeloCor })
  const matAcessorio = obterMaterialToon(`chibi-acessorio-${id}`, { color: perfil.acessorioCor })

  // --- PERNAS CURTAS CHIBI (pivô no quadril em y = 0.30) ---
  const geoPerna = registrarGeo(new THREE.CapsuleGeometry(0.068, 0.15, 3, 8))
  const pernaEsq = new THREE.Group()
  pernaEsq.position.set(-0.095, 0.30, 0)
  pernaEsq.name = `chibi-${id}-perna-esq`
  const meshPernaEsq = ativarSombras(new THREE.Mesh(geoPerna, matCalca))
  meshPernaEsq.position.y = -0.15
  pernaEsq.add(meshPernaEsq)

  const pernaDir = new THREE.Group()
  pernaDir.position.set(0.095, 0.30, 0)
  pernaDir.name = `chibi-${id}-perna-dir`
  const meshPernaDir = ativarSombras(new THREE.Mesh(geoPerna, matCalca))
  meshPernaDir.position.y = -0.15
  pernaDir.add(meshPernaDir)

  // Sapatinhos fofos na base das pernas (mantendo geometria compartilhada entre ambos)
  const geoSapato = registrarGeo(new THREE.SphereGeometry(0.072, 8, 6))
  geoSapato.scale(1.0, 0.65, 1.32)
  const sapatoEsq = ativarSombras(new THREE.Mesh(geoSapato, matSapato))
  sapatoEsq.position.set(0, -0.25, 0.025)
  pernaEsq.add(sapatoEsq)
  const sapatoDir = ativarSombras(new THREE.Mesh(geoSapato, matSapato))
  sapatoDir.position.set(0, -0.25, 0.025)
  pernaDir.add(sapatoDir)

  corpo.add(pernaEsq, pernaDir)

  // --- TORSO ARREDONDADO (y = 0.29 .. 0.70) ---
  const tronco = new THREE.Group()
  tronco.position.set(0, 0.495, 0)
  tronco.name = `chibi-${id}-tronco`
  const geoTorso = registrarGeo(new THREE.CylinderGeometry(0.155, 0.215, 0.41, 10))
  const meshTorso = ativarSombras(new THREE.Mesh(geoTorso, matRoupa))
  tronco.add(meshTorso)

  // Detalhes de vestuário específicos no torso
  if (id === 'jogador') {
    // Cachecol âmbar ao redor do pescoço + mochila marrom-mel nas costas
    const geoCachecol = registrarGeo(new THREE.TorusGeometry(0.16, 0.046, 6, 12))
    geoCachecol.rotateX(Math.PI / 2)
    const cachecol = ativarSombras(new THREE.Mesh(geoCachecol, matDetalhe))
    cachecol.position.y = 0.165
    tronco.add(cachecol)

    const geoMochila = registrarGeo(new THREE.BoxGeometry(0.24, 0.26, 0.14))
    const matMochila = obterMaterialToon('chibi-jogador-mochila', { color: 0xa86434 })
    const mochila = ativarSombras(new THREE.Mesh(geoMochila, matMochila))
    mochila.position.set(0, 0.01, -0.2)
    tronco.add(mochila)
  } else if (id === 'ciaran') {
    // Faixa/colarinho ferroviário dourado e gravata bordô
    const geoGravata = registrarGeo(new THREE.BoxGeometry(0.065, 0.22, 0.04))
    const matGravata = obterMaterialToon('chibi-ciaran-gravata', { color: 0x9e2a3b })
    const gravata = ativarSombras(new THREE.Mesh(geoGravata, matGravata))
    gravata.position.set(0, 0.03, 0.175)
    tronco.add(gravata)
  } else if (id === 'aoife') {
    // Avental verde de pub envolvendo a frente do torso
    const geoAvental = registrarGeo(new THREE.CylinderGeometry(0.168, 0.226, 0.31, 10, 1, true, -Math.PI * 0.44, Math.PI * 0.88))
    const avental = ativarSombras(new THREE.Mesh(geoAvental, matDetalhe))
    avental.position.y = -0.025
    tronco.add(avental)
  } else if (id === 'niamh') {
    // Faixa frontal de blusa verde-menta sob o cardigã vibrante
    const geoBlusa = registrarGeo(new THREE.BoxGeometry(0.12, 0.31, 0.06))
    const blusa = ativarSombras(new THREE.Mesh(geoBlusa, matDetalhe))
    blusa.position.set(0, 0.01, 0.16)
    tronco.add(blusa)
  } else if (id === 'maeve') {
    // Gola branca universitária
    const geoGola = registrarGeo(new THREE.TorusGeometry(0.145, 0.036, 6, 12))
    geoGola.rotateX(Math.PI / 2)
    const gola = ativarSombras(new THREE.Mesh(geoGola, matDetalhe))
    gola.position.y = 0.165
    tronco.add(gola)
  } else if (id === 'eoin') {
    // Gola erguida da capa bege + faixa do suéter musgo
    const geoSueter = registrarGeo(new THREE.BoxGeometry(0.11, 0.28, 0.05))
    const sueter = ativarSombras(new THREE.Mesh(geoSueter, matDetalhe))
    sueter.position.set(0, 0.03, 0.165)
    tronco.add(sueter)
  } else if (id === 'seamus') {
    // Colete caramelo frontal sob o paletó tweed
    const geoColete = registrarGeo(new THREE.BoxGeometry(0.13, 0.29, 0.05))
    const colete = ativarSombras(new THREE.Mesh(geoColete, matDetalhe))
    colete.position.set(0, 0.01, 0.165)
    tronco.add(colete)
  }

  corpo.add(tronco)

  // --- BRAÇOS CURTOS COM PIVÔ NOS OMBROS (y = 0.61) ---
  const geoBraco = registrarGeo(new THREE.CapsuleGeometry(0.052, 0.14, 3, 8))
  const bracoEsq = new THREE.Group()
  bracoEsq.position.set(-0.225, 0.61, 0)
  bracoEsq.name = `chibi-${id}-braco-esq`
  const meshBracoEsq = ativarSombras(new THREE.Mesh(geoBraco, matRoupa))
  meshBracoEsq.position.y = -0.11
  meshBracoEsq.rotation.z = 0.14
  bracoEsq.add(meshBracoEsq)

  const bracoDir = new THREE.Group()
  bracoDir.position.set(0.225, 0.61, 0)
  bracoDir.name = `chibi-${id}-braco-dir`
  const meshBracoDir = ativarSombras(new THREE.Mesh(geoBraco, matRoupa))
  meshBracoDir.position.y = -0.11
  meshBracoDir.rotation.z = -0.14
  bracoDir.add(meshBracoDir)

  // Cesto da feira da Niamh preso ao braço direito
  if (id === 'niamh') {
    const geoCesto = registrarGeo(new THREE.CylinderGeometry(0.11, 0.085, 0.13, 8))
    const cesto = ativarSombras(new THREE.Mesh(geoCesto, matAcessorio))
    cesto.position.set(0.07, -0.2, 0.08)
    bracoDir.add(cesto)
  }

  corpo.add(bracoEsq, bracoDir)

  // --- CABEÇA GRANDE CHIBI (pivô no pescoço em y = 0.69; proporção ~44-47% da altura total) ---
  const cabeca = new THREE.Group()
  cabeca.position.set(0, 0.69, 0)
  cabeca.name = `chibi-${id}-cabeca`

  const geoCabeca = registrarGeo(new THREE.SphereGeometry(0.26, 12, 9))
  geoCabeca.scale(1.04, 0.96, 1.0)
  const meshCabeca = ativarSombras(new THREE.Mesh(geoCabeca, matPele))
  meshCabeca.position.y = 0.255
  cabeca.add(meshCabeca)

  // Placa frontal curva do rosto expressivo (alinhada em +Z)
  const geoRosto = registrarGeo(
    new THREE.SphereGeometry(0.266, 10, 7, Math.PI / 2 - 0.78, 1.56, 0.74, 1.48),
  )
  geoRosto.scale(1.04, 0.96, 1.0)
  const texRosto = obterTexturaRostoChibi({
    id,
    peleHex: perfil.peleHex,
    olhosHex: perfil.olhosHex,
    sobrancelhaHex: perfil.cabeloHex,
    sorriso: perfil.sorriso,
    bigodeHex: perfil.bigodeHex,
    oculos: perfil.oculos,
  })
  const matRosto = obterMaterialToon(`chibi-rosto-${id}`, {
    color: 0xffffff,
    map: texRosto,
  })
  const meshRosto = ativarSombras(new THREE.Mesh(geoRosto, matRosto), false, true)
  meshRosto.position.y = 0.255
  cabeca.add(meshRosto)

  // Cabelo base modelado em 3D (calota inclinada para trás para emoldurar o rosto)
  const geoCabeloBase = registrarGeo(
    new THREE.SphereGeometry(0.275, 11, 7, 0, Math.PI * 2, 0, Math.PI * 0.62),
  )
  geoCabeloBase.scale(1.05, 0.98, 1.04)
  const meshCabelo = ativarSombras(new THREE.Mesh(geoCabeloBase, matCabelo))
  meshCabelo.position.set(0, 0.265, -0.018)
  meshCabelo.rotation.x = -0.34
  cabeca.add(meshCabelo)

  // Chapéu / penteado / acessório característico na cabeça
  if (id === 'jogador') {
    // Boné/gorro esportivo vibrante com aba curta (original de Dublin)
    const geoGorro = registrarGeo(
      new THREE.SphereGeometry(0.284, 11, 7, 0, Math.PI * 2, 0, Math.PI * 0.48),
    )
    geoGorro.scale(1.04, 0.94, 1.04)
    const gorro = ativarSombras(new THREE.Mesh(geoGorro, matAcessorio))
    gorro.position.set(0, 0.28, -0.005)
    cabeca.add(gorro)

    const geoAba = registrarGeo(new THREE.CylinderGeometry(0.22, 0.25, 0.034, 9, 1, false, -Math.PI * 0.35, Math.PI * 0.7))
    const aba = ativarSombras(new THREE.Mesh(geoAba, matAcessorio))
    aba.position.set(0, 0.31, 0.14)
    aba.rotation.x = 0.14
    cabeca.add(aba)
  } else if (id === 'ciaran') {
    // Quepe ferroviário azul-marinho com faixa dourada e viseira
    const geoQuepe = registrarGeo(new THREE.CylinderGeometry(0.27, 0.238, 0.11, 10))
    const quepe = ativarSombras(new THREE.Mesh(geoQuepe, matAcessorio))
    quepe.position.set(0, 0.465, 0)
    cabeca.add(quepe)

    const geoViseira = registrarGeo(new THREE.BoxGeometry(0.26, 0.028, 0.17))
    const matViseira = obterMaterialStandard('chibi-ciaran-viseira', {
      color: 0x162030,
      roughness: 0.28,
      metalness: 0.2,
    })
    const viseira = ativarSombras(new THREE.Mesh(geoViseira, matViseira))
    viseira.position.set(0, 0.415, 0.205)
    viseira.rotation.x = 0.16
    cabeca.add(viseira)
  } else if (id === 'aoife') {
    // Coque alto arredondado de cabelo ruivo no topo posterior
    const geoCoque = registrarGeo(new THREE.SphereGeometry(0.108, 9, 7))
    const coque = ativarSombras(new THREE.Mesh(geoCoque, matCabelo))
    coque.position.set(0, 0.495, -0.13)
    cabeca.add(coque)
  } else if (id === 'niamh') {
    // Mechas laterais fofas do cabelo ondulado
    const geoMecha = registrarGeo(new THREE.SphereGeometry(0.10, 7, 5))
    geoMecha.scale(0.8, 1.35, 0.9)
    const mechaEsq = ativarSombras(new THREE.Mesh(geoMecha, matCabelo))
    mechaEsq.position.set(-0.245, 0.205, -0.02)
    const mechaDir = ativarSombras(new THREE.Mesh(geoMecha, matCabelo))
    mechaDir.position.set(0.245, 0.205, -0.02)
    cabeca.add(mechaEsq, mechaDir)
  } else if (id === 'maeve') {
    // Óculos redondos dourados 3D + acabamento chanel
    const matOculos = obterMaterialStandard('chibi-maeve-oculos', {
      color: perfil.acessorioCor,
      roughness: 0.25,
      metalness: 0.72,
    })
    const geoAro = registrarGeo(new THREE.TorusGeometry(0.064, 0.011, 5, 10))
    const aroEsq = new THREE.Mesh(geoAro, matOculos)
    aroEsq.position.set(-0.088, 0.255, 0.268)
    const aroDir = new THREE.Mesh(geoAro, matOculos)
    aroDir.position.set(0.088, 0.255, 0.268)
    cabeca.add(aroEsq, aroDir)
  } else if (id === 'eoin') {
    // Tufos desalinhados expressivos no topo da cabeça
    const geoTufo = registrarGeo(new THREE.ConeGeometry(0.072, 0.135, 5))
    const tufo1 = ativarSombras(new THREE.Mesh(geoTufo, matCabelo))
    tufo1.position.set(-0.065, 0.515, 0.035)
    tufo1.rotation.set(0.25, 0, 0.38)
    const tufo2 = ativarSombras(new THREE.Mesh(geoTufo, matCabelo))
    tufo2.position.set(0.075, 0.51, 0.01)
    tufo2.rotation.set(-0.12, 0, -0.44)
    cabeca.add(tufo1, tufo2)
  } else if (id === 'seamus') {
    // Boina irlandesa tweed + barba grisalha arredondada
    const geoBoina = registrarGeo(new THREE.CylinderGeometry(0.25, 0.28, 0.095, 10))
    const boina = ativarSombras(new THREE.Mesh(geoBoina, matAcessorio))
    boina.position.set(0, 0.465, 0.025)
    boina.rotation.x = 0.08
    cabeca.add(boina)

    const geoBarba = registrarGeo(new THREE.SphereGeometry(0.148, 9, 7))
    geoBarba.scale(1.22, 0.72, 0.78)
    const barba = ativarSombras(new THREE.Mesh(geoBarba, matCabelo))
    barba.position.set(0, 0.11, 0.188)
    cabeca.add(barba)
  }

  corpo.add(cabeca)

  // Fase determinística de respiração por ID para que NPCs não respirem em uníssono mecânico
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 1000
  const faseIdle = (hash / 1000) * Math.PI * 2

  return {
    id,
    perfil,
    grupo,
    partes: {
      corpo,
      cabeca,
      tronco,
      bracoEsq,
      bracoDir,
      pernaEsq,
      pernaDir,
      sombraContato,
    },
    faseIdle,
    anguloAtualY: 0,
    descartar: () => {
      for (const geo of geometriasCriadas) {
        geo.dispose()
      }
      geometriasCriadas.length = 0
    },
  }
}

/**
 * Atualiza a animação procedural chibi:
 * - Passo saltitante ao caminhar (alternância pernas/braços + salto vertical + balanço de cabeça);
 * - Respiração suave em idle;
 * - Rotação suavizada para a direção atual.
 */
export function atualizarAnimacaoChibi(
  chibi: PersonagemChibi3D,
  estado: EstadoAnimacaoChibi,
): void {
  const { partes } = chibi
  const alvoY = direcaoParaAnguloY(estado.direcao)

  if (estado.giroInstantaneo || estado.dtSec <= 0) {
    chibi.anguloAtualY = alvoY
  } else {
    const delta = normalizarDeltaAngulo(alvoY - chibi.anguloAtualY)
    const fator = 1 - Math.exp(-16 * estado.dtSec)
    chibi.anguloAtualY += delta * fator
  }
  chibi.grupo.rotation.y = chibi.anguloAtualY

  if (estado.andando) {
    const fase = estado.tempoMs * 0.0155
    const seno = Math.sin(fase)
    const salto = Math.abs(seno) * 0.088

    partes.pernaEsq.rotation.x = seno * 0.65
    partes.pernaDir.rotation.x = -seno * 0.65
    partes.bracoEsq.rotation.x = -seno * 0.52
    partes.bracoDir.rotation.x = seno * 0.52

    partes.corpo.position.y = salto
    partes.tronco.scale.set(1, 1, 1)
    partes.cabeca.rotation.z = seno * 0.068
    partes.cabeca.rotation.x = Math.abs(Math.cos(fase)) * 0.045

    const escalaSombra = Math.max(0.76, 1 - salto * 1.6)
    partes.sombraContato.scale.set(escalaSombra, escalaSombra, escalaSombra)
  } else {
    const resp = Math.sin(estado.tempoMs * 0.0028 + chibi.faseIdle)
    const suavizar = estado.dtSec > 0 ? Math.min(1, estado.dtSec * 12) : 1

    partes.pernaEsq.rotation.x *= 1 - suavizar
    partes.pernaDir.rotation.x *= 1 - suavizar
    partes.bracoEsq.rotation.x = THREE.MathUtils.lerp(partes.bracoEsq.rotation.x, resp * 0.035, suavizar)
    partes.bracoDir.rotation.x = THREE.MathUtils.lerp(partes.bracoDir.rotation.x, -resp * 0.035, suavizar)

    partes.corpo.position.y = Math.max(0, resp) * 0.016
    partes.tronco.scale.set(1, 1 + resp * 0.02, 1)
    partes.cabeca.rotation.z *= 1 - suavizar
    partes.cabeca.rotation.x = resp * 0.028
    partes.sombraContato.scale.set(1, 1, 1)
  }
}

/** Mede as proporções geométricas (altura total e razão da cabeça) diretamente pelas bounding boxes 3D. */
export function medirProporcaoChibi(chibi: PersonagemChibi3D): ProporcaoChibiMedida {
  chibi.grupo.updateMatrixWorld(true)
  const caixaCorpo = new THREE.Box3().setFromObject(chibi.partes.corpo)
  const caixaCabeca = new THREE.Box3().setFromObject(chibi.partes.cabeca)
  const alturaTotal = Math.max(0.001, caixaCorpo.max.y - caixaCorpo.min.y)
  const alturaCabeca = Math.max(0, caixaCabeca.max.y - caixaCabeca.min.y)
  return {
    alturaTotal,
    alturaCabeca,
    razaoCabeca: alturaCabeca / alturaTotal,
  }
}

/**
 * Cria o marcador/bolha 3D flutuante que aparece sobre um morador, mala verde ou placa
 * quando interativo à frente do jogador.
 */
export function criarMarcadorInteracao3D(): MarcadorInteracao3D {
  const grupo = new THREE.Group()
  grupo.name = 'marcador-interacao-3d'
  grupo.visible = false

  const geoPlaca = new THREE.PlaneGeometry(0.56, 0.56)
  const geoPonta = new THREE.ConeGeometry(0.085, 0.14, 6)
  geoPonta.rotateX(Math.PI)

  const matPlaca = obterMaterialBasico('marcador-bolha-fala', {
    map: obterTexturaBolhaInteracao('…'),
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const matPonta = obterMaterialBasico('marcador-bolha-ponta', {
    color: PALETA_DIORAMA.bolhaContorno,
  })

  const placa = new THREE.Mesh(geoPlaca, matPlaca)
  placa.position.y = 0.24
  // Inclina levemente em direção à câmera superior (pitch ~50°) para máxima nitidez
  placa.rotation.x = -0.58

  const ponta = new THREE.Mesh(geoPonta, matPonta)
  ponta.position.y = 0.02

  grupo.add(placa, ponta)

  let simboloAtual: '…' | '!' | '?' = '…'

  return {
    grupo,
    definirAlvo: (ativo, simbolo, worldX, worldY, worldZ, tempoMs) => {
      grupo.visible = ativo
      if (!ativo) return
      if (simbolo !== simboloAtual) {
        simboloAtual = simbolo
        placa.material = obterMaterialBasico(`marcador-bolha-${simbolo}`, {
          map: obterTexturaBolhaInteracao(simbolo),
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      }
      const flutuacao = Math.sin(tempoMs * 0.0055) * 0.075
      grupo.position.set(worldX, worldY + flutuacao, worldZ)
    },
    descartar: () => {
      geoPlaca.dispose()
      geoPonta.dispose()
    },
  }
}
