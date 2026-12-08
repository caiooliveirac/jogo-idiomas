// Testes de contrato dos perfis de ativos (desktop vs mobile) e integração real do pipeline GLB/texturas.
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { crc32, deflateSync } from 'node:zlib'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { afterEach, describe, expect, it } from 'vitest'
import {
  definirIndicePerfisAssetsParaTeste,
  extrairIndicePerfis,
  listarArquivosPerfil,
  normalizarBaseUrl,
  normalizarChaveModelo,
  normalizarChaveTextura,
  obterIndicePerfisAssets,
  resolverUrlModelo,
  resolverUrlTextura,
  resumoPerfis,
  selecionarPerfilAssets,
  type IndicePerfisAssets,
  type ManifestoPerfisAssets,
} from './perfis-assets.ts'
import {
  calcularDimensoesAlvo,
  checarAssetsMobile,
  detectarEncodersDisponiveis,
  gerarAssetsMobile,
  gerarIndicePerfisAssets,
  inspecionarImagensGlbBuffer,
  lerDimensoesImagem,
  pngTemAlfa,
  redimensionarImagemBuffer,
  reempacotarGlbComImagens,
  sha256Buffer,
  verificarPreservacaoNaoImagemGlb,
// @ts-expect-error script .mjs sem tipos
} from '../../scripts/assets-mobile.mjs'
// @ts-expect-error script .mjs sem tipos
import { postura } from '../../scripts/postura.mjs'

const dirsTemporarios: string[] = []

function criarDirTemp(prefixo = 'perfis-assets-'): string {
  const d = mkdtempSync(join(tmpdir(), prefixo))
  dirsTemporarios.push(d)
  return d
}

afterEach(() => {
  definirIndicePerfisAssetsParaTeste(null)
  for (const d of dirsTemporarios.splice(0)) {
    rmSync(d, { recursive: true, force: true })
  }
})

/** PNG escrito em Node puro: cor chapada meio transparente (RGBA) ou degradê vertical opaco (RGB). */
function pngSintetico(largura: number, altura: number, comAlfa: boolean): Buffer {
  const canais = comAlfa ? 4 : 3
  const passo = 1 + largura * canais // 1 byte de filtro (0) por linha
  const bruto = Buffer.alloc(passo * altura)
  for (let y = 0; y < altura; y++) {
    const t = y / Math.max(1, altura - 1)
    const cor = comAlfa
      ? [210, 95, 40, 128]
      : [Math.round(0x2d + (0xe8 - 0x2d) * t), Math.round(0x5a + (0xb4 - 0x5a) * t), Math.round(0x88 + (0x4c - 0x88) * t)]
    for (let x = 0; x < largura; x++) bruto.set(cor, y * passo + 1 + x * canais)
  }
  const bloco = (tipo: string, dados: Buffer) => {
    const corpo = Buffer.concat([Buffer.from(tipo, 'ascii'), dados])
    const b = Buffer.alloc(8 + corpo.length)
    b.writeUInt32BE(dados.length, 0)
    corpo.copy(b, 4)
    b.writeUInt32BE(crc32(corpo), 4 + corpo.length)
    return b
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(largura, 0)
  ihdr.writeUInt32BE(altura, 4)
  ihdr[8] = 8
  ihdr[9] = comAlfa ? 6 : 2
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr),
    bloco('IDAT', deflateSync(bruto)),
    bloco('IEND', Buffer.alloc(0)),
  ])
}

/**
 * Imagem de teste sem exigir mais do que o pipeline exige: o PNG nasce em Node puro e o JPEG é
 * convertido pelo mesmo encoder que o pipeline escolheria (magick, convert, ffmpeg ou sips).
 * Antes só ImageMagick servia, e o check ficava vermelho onde o build funcionava (magalu: ffmpeg).
 */
function criarImagemSintetica(largura: number, altura: number, formato: 'jpeg' | 'png', comAlfa = false): Buffer {
  const png = pngSintetico(largura, altura, comAlfa)
  if (formato === 'png') return png
  const dir = criarDirTemp('imagem-sintetica-')
  const ent = join(dir, 'in.png')
  const sai = join(dir, 'out.jpg')
  writeFileSync(ent, png)
  const enc = (detectarEncodersDisponiveis() as string[])[0]
  const args = enc === 'ffmpeg' ? ['-y', '-v', 'error', '-i', ent, '-pix_fmt', 'yuvj420p', '-q:v', '4', sai]
    : enc === 'sips' ? ['-s', 'format', 'jpeg', ent, '--out', sai]
    : [ent, sai]
  const res = spawnSync(enc ?? 'magick', args, { maxBuffer: 50e6 })
  if (res.status !== 0) throw new Error(`Falha ao converter imagem sintética com ${enc ?? 'nenhum encoder'}: ${res.stderr?.toString('utf8') ?? res.error}`)
  return readFileSync(sai)
}

function montarGlbSinteticoComDuasImagens(imgGrande: Buffer, mimeGrande: string, imgPequena: Buffer, mimePequena: string): Buffer {
  const payloadMalha = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16])
  const align4 = (n: number) => (n + 3) & ~3
  const pad = (b: Buffer) => {
    const falta = align4(b.length) - b.length
    return falta > 0 ? Buffer.concat([b, Buffer.alloc(falta)]) : b
  }
  const p0 = pad(imgGrande)
  const p1 = pad(imgPequena)
  const p2 = pad(payloadMalha)
  const bin = Buffer.concat([p0, p1, p2])
  const json = {
    asset: { version: '2.0' },
    buffers: [{ byteLength: bin.length }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: imgGrande.length },
      { buffer: 0, byteOffset: p0.length, byteLength: imgPequena.length },
      { buffer: 0, byteOffset: p0.length + p1.length, byteLength: payloadMalha.length },
    ],
    images: [
      { name: 'Grande', bufferView: 0, mimeType: mimeGrande },
      { name: 'Pequena', bufferView: 1, mimeType: mimePequena },
    ],
  }
  const jsonRaw = Buffer.from(JSON.stringify(json), 'utf8')
  const jsonPad = align4(jsonRaw.length) - jsonRaw.length
  const jsonChunk = jsonPad > 0 ? Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonRaw
  const total = 12 + 8 + jsonChunk.length + 8 + bin.length
  const header = Buffer.alloc(12)
  header.writeUInt32LE(0x46546c67, 0)
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(total, 8)
  const jHdr = Buffer.alloc(8)
  jHdr.writeUInt32LE(jsonChunk.length, 0)
  jHdr.writeUInt32LE(0x4e4f534a, 4)
  const bHdr = Buffer.alloc(8)
  bHdr.writeUInt32LE(bin.length, 0)
  bHdr.writeUInt32LE(0x004e4942, 4)
  return Buffer.concat([header, jHdr, jsonChunk, bHdr, bin])
}

async function carregarGlbThree(caminho: string) {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  loader.register(() => ({ name: 'semTextura', loadTexture: () => Promise.resolve(new THREE.Texture()) }))
  loader.register(() => ({ name: 'EXT_texture_webp', loadTexture: () => Promise.resolve(new THREE.Texture()) }))
  const buf = readFileSync(caminho)
  return new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((ok, err) => {
    loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', ok, err)
  })
}

function contarGeometria(gltf: { scene: THREE.Group; animations: THREE.AnimationClip[] }) {
  let malhas = 0
  let vertices = 0
  let skinned = 0
  let ossos = 0
  gltf.scene.traverse(o => {
    const m = o as THREE.Mesh
    if (m.isMesh) {
      malhas++
      vertices += m.geometry.attributes.position?.count ?? 0
    }
    const sm = o as THREE.SkinnedMesh
    if (sm.isSkinnedMesh) {
      skinned++
      ossos += sm.skeleton?.bones?.length ?? 0
    }
  })
  return { malhas, vertices, skinned, ossos, animacoes: gltf.animations.length }
}

describe('perfis-assets: seleção e resolução síncrona de URLs', () => {
  it('selecionarPerfilAssets aplica prioridade ?perfil > ?leve > ehCelular', () => {
    expect(selecionarPerfilAssets()).toBe('desktop')
    expect(selecionarPerfilAssets({ ehCelular: false })).toBe('desktop')
    expect(selecionarPerfilAssets({ ehCelular: true })).toBe('mobile')

    // ?perfil tem prioridade máxima sobre ?leve e sobre ehCelular
    expect(selecionarPerfilAssets({ busca: '?perfil=mobile', ehCelular: false })).toBe('mobile')
    expect(selecionarPerfilAssets({ busca: '?perfil=desktop', ehCelular: true })).toBe('desktop')
    expect(selecionarPerfilAssets({ busca: '?perfil=mobile&leve=0', ehCelular: false })).toBe('mobile')
    expect(selecionarPerfilAssets({ busca: '?perfil=desktop&leve=1', ehCelular: true })).toBe('desktop')
    expect(selecionarPerfilAssets({ busca: '?perfil=MOBILE', ehCelular: false })).toBe('mobile')
    expect(selecionarPerfilAssets({ busca: '/jogo/?perfil=Desktop&leve=1', ehCelular: true })).toBe('desktop')

    // ?leve mantém compatibilidade com gpu.ts
    expect(selecionarPerfilAssets({ busca: '?leve=1', ehCelular: false })).toBe('mobile')
    expect(selecionarPerfilAssets({ busca: '?leve=0', ehCelular: true })).toBe('desktop')

    // Valor inválido em ?perfil cai para ?leve e depois ehCelular
    expect(selecionarPerfilAssets({ busca: '?perfil=invalido&leve=1', ehCelular: false })).toBe('mobile')
    expect(selecionarPerfilAssets({ busca: '?perfil=invalido', ehCelular: true })).toBe('mobile')
    expect(selecionarPerfilAssets({ busca: '?perfil=invalido', ehCelular: false })).toBe('desktop')
  })

  it('normaliza chaves e resolve URLs de modelos e texturas sem pedido extra', () => {
    const indice: IndicePerfisAssets = {
      modelos: ['frau_hug', 'casa1', 'sub/praca'],
      texturas: ['chao_hd.jpg', 'mosaicos/grande.png'],
    }

    expect(normalizarBaseUrl('/jogo/')).toBe('/jogo/')
    expect(normalizarBaseUrl('/jogo')).toBe('/jogo/')
    expect(normalizarBaseUrl('')).toBe('')
    expect(normalizarChaveModelo('/jogo/modelos/frau_hug.glb')).toBe('frau_hug')
    expect(normalizarChaveModelo('mobile/modelos/sub/praca.glb')).toBe('sub/praca')
    expect(normalizarChaveTextura('/texturas/chao_hd.jpg')).toBe('chao_hd.jpg')
    expect(normalizarChaveTextura('mobile/texturas/mosaicos/grande.png')).toBe('mosaicos/grande.png')

    // Perfil mobile usa /mobile/ somente para chaves presentes no índice
    expect(resolverUrlModelo('frau_hug', 'mobile', '/jogo/', indice)).toBe('/jogo/mobile/modelos/frau_hug.glb')
    expect(resolverUrlModelo('/modelos/frau_hug.glb', 'mobile', '/jogo', indice)).toBe('/jogo/mobile/modelos/frau_hug.glb')
    expect(resolverUrlModelo('sub/praca', 'mobile', '/jogo/', indice)).toBe('/jogo/mobile/modelos/sub/praca.glb')
    expect(resolverUrlModelo('yilmaz', 'mobile', '/jogo/', indice)).toBe('/jogo/modelos/yilmaz.glb')
    expect(resolverUrlModelo('anim/heroi.glb', 'mobile', '/jogo/', indice)).toBe('/jogo/modelos/anim/heroi.glb')

    // Perfil desktop sempre aponta para os ativos canônicos em alta resolução
    expect(resolverUrlModelo('frau_hug', 'desktop', '/jogo/', indice)).toBe('/jogo/modelos/frau_hug.glb')
    expect(resolverUrlModelo('yilmaz', 'desktop', '/jogo/', indice)).toBe('/jogo/modelos/yilmaz.glb')

    // Texturas soltas seguem o mesmo contrato
    expect(resolverUrlTextura('chao_hd.jpg', 'mobile', '/jogo/', indice)).toBe('/jogo/mobile/texturas/chao_hd.jpg')
    expect(resolverUrlTextura('texturas/mosaicos/grande.png', 'mobile', '/jogo/', indice)).toBe('/jogo/mobile/texturas/mosaicos/grande.png')
    expect(resolverUrlTextura('chao_freiburg.jpg', 'mobile', '/jogo/', indice)).toBe('/jogo/texturas/chao_freiburg.jpg')
    expect(resolverUrlTextura('chao_hd.jpg', 'desktop', '/jogo/', indice)).toBe('/jogo/texturas/chao_hd.jpg')
  })

  it('lê o índice injetado em build (__PERFIS_ASSETS__) e aceita override explícito em testes', () => {
    const injetado = obterIndicePerfisAssets()
    expect(injetado.modelos).toContain('frau_hug')
    expect(injetado.modelos).toContain('baker_basket')
    expect(injetado.modelos).toContain('casa1')
    expect(injetado.modelos).not.toContain('yilmaz')
    expect(injetado.modelos).not.toContain('anim/heroi')
    expect(resolverUrlModelo('frau_hug', 'mobile', '/jogo/')).toBe('/jogo/mobile/modelos/frau_hug.glb')
    expect(resolverUrlModelo('yilmaz', 'mobile', '/jogo/')).toBe('/jogo/modelos/yilmaz.glb')

    definirIndicePerfisAssetsParaTeste({ modelos: ['somente_este'], texturas: ['tex_2k.png'] })
    expect(resolverUrlModelo('frau_hug', 'mobile', '/jogo/')).toBe('/jogo/modelos/frau_hug.glb')
    expect(resolverUrlModelo('somente_este', 'mobile', '/jogo/')).toBe('/jogo/mobile/modelos/somente_este.glb')
    expect(resolverUrlTextura('tex_2k.png', 'mobile', '/jogo/')).toBe('/jogo/mobile/texturas/tex_2k.png')
  })

  it('listarArquivosPerfil e resumoPerfis separam estritamente desktop, mobile e compartilhados', () => {
    const manifesto: ManifestoPerfisAssets = {
      versao: 1,
      limiteTexturaMobilePx: 1024,
      variantesMobile: { modelos: ['frau_hug'], texturas: ['banner_2k.png'] },
      ativos: [
        {
          tipo: 'modelo', chave: 'anim/heroi', desktop: 'modelos/anim/heroi.glb', mobile: 'modelos/anim/heroi.glb',
          temVarianteMobile: false, maxPxOriginal: 0, maxPxMobile: 0, bytesDesktop: 900_000, bytesMobile: 900_000,
          sha256Desktop: 'a', sha256Mobile: 'a',
        },
        {
          tipo: 'modelo', chave: 'frau_hug', desktop: 'modelos/frau_hug.glb', mobile: 'mobile/modelos/frau_hug.glb',
          temVarianteMobile: true, maxPxOriginal: 2048, maxPxMobile: 1024, bytesDesktop: 3_500_000, bytesMobile: 450_000,
          sha256Desktop: 'b', sha256Mobile: 'b2',
        },
        {
          tipo: 'modelo', chave: 'yilmaz', desktop: 'modelos/yilmaz.glb', mobile: 'modelos/yilmaz.glb',
          temVarianteMobile: false, maxPxOriginal: 1024, maxPxMobile: 1024, bytesDesktop: 460_000, bytesMobile: 460_000,
          sha256Desktop: 'c', sha256Mobile: 'c',
        },
        {
          tipo: 'textura', chave: 'banner_2k.png', desktop: 'texturas/banner_2k.png', mobile: 'mobile/texturas/banner_2k.png',
          temVarianteMobile: true, maxPxOriginal: 2048, maxPxMobile: 1024, bytesDesktop: 800_000, bytesMobile: 140_000,
          sha256Desktop: 'd', sha256Mobile: 'd2',
        },
        {
          tipo: 'textura', chave: 'agua_normal1.jpg', desktop: 'texturas/agua_normal1.jpg', mobile: 'texturas/agua_normal1.jpg',
          temVarianteMobile: false, maxPxOriginal: 512, maxPxMobile: 512, bytesDesktop: 80_000, bytesMobile: 80_000,
          sha256Desktop: 'e', sha256Mobile: 'e',
        },
      ],
      perfis: {
        desktop: {
          arquivos: [
            'modelos/anim/heroi.glb',
            'modelos/frau_hug.glb',
            'modelos/yilmaz.glb',
            'texturas/agua_normal1.jpg',
            'texturas/banner_2k.png',
          ],
          totalBytes: 5_740_000,
        },
        mobile: {
          arquivos: [
            'mobile/modelos/frau_hug.glb',
            'mobile/texturas/banner_2k.png',
            'modelos/anim/heroi.glb',
            'modelos/yilmaz.glb',
            'texturas/agua_normal1.jpg',
          ],
          totalBytes: 2_030_000,
        },
      },
      particao: {
        compartilhados: ['modelos/anim/heroi.glb', 'modelos/yilmaz.glb', 'texturas/agua_normal1.jpg'],
        exclusivosDesktop: ['modelos/frau_hug.glb', 'texturas/banner_2k.png'],
        exclusivosMobile: ['mobile/modelos/frau_hug.glb', 'mobile/texturas/banner_2k.png'],
      },
    }

    const arqsDesktop = listarArquivosPerfil(manifesto, 'desktop')
    const arqsMobile = listarArquivosPerfil(manifesto, 'mobile')

    expect(new Set(arqsDesktop).size).toBe(arqsDesktop.length)
    expect(new Set(arqsMobile).size).toBe(arqsMobile.length)

    // mobile nunca inclui exclusivosDesktop; desktop nunca inclui exclusivosMobile
    for (const f of manifesto.particao.exclusivosDesktop) {
      expect(arqsMobile).not.toContain(f)
      expect(arqsDesktop).toContain(f)
    }
    for (const f of manifesto.particao.exclusivosMobile) {
      expect(arqsDesktop).not.toContain(f)
      expect(arqsMobile).toContain(f)
    }
    // compartilhados aparecem exatamente uma vez em ambos os perfis
    for (const f of manifesto.particao.compartilhados) {
      expect(arqsDesktop.filter(x => x === f)).toHaveLength(1)
      expect(arqsMobile.filter(x => x === f)).toHaveLength(1)
    }

    expect(extrairIndicePerfis(manifesto)).toEqual({ modelos: ['frau_hug'], texturas: ['banner_2k.png'] })
    expect(resumoPerfis(manifesto)).toEqual({
      limiteTexturaMobilePx: 1024,
      totalAtivos: 5,
      totalModelos: 3,
      totalTexturas: 2,
      totalVariantesMobile: 2,
      variantesMobileModelos: 1,
      variantesMobileTexturas: 1,
      compartilhados: 3,
      exclusivosDesktop: 2,
      exclusivosMobile: 2,
      bytesDesktop: 5_740_000,
      bytesMobile: 2_030_000,
      economiaBytes: 3_710_000,
      economiaPct: 64.63,
      maxPxOriginal: 2048,
      maxPxMobile: 1024,
    })
  })
})

describe('assets-mobile: cálculo de dimensões e reempacotamento cirúrgico multi-imagem', () => {
  it('calcularDimensoesAlvo preserva proporção e nunca amplia imagens ≤ 1024 px', () => {
    expect(calcularDimensoesAlvo(2048, 2048)).toEqual({ largura: 1024, altura: 1024, redimensionar: true })
    expect(calcularDimensoesAlvo(2048, 1024)).toEqual({ largura: 1024, altura: 512, redimensionar: true })
    expect(calcularDimensoesAlvo(1600, 2400)).toEqual({ largura: 683, altura: 1024, redimensionar: true })
    expect(calcularDimensoesAlvo(1024, 1024)).toEqual({ largura: 1024, altura: 1024, redimensionar: false })
    expect(calcularDimensoesAlvo(512, 512)).toEqual({ largura: 512, altura: 512, redimensionar: false })
  })

  it('GLB com duas imagens reduz só a > 1024 px (PNG com alfa) e preserva a ≤ 1024 px + malha byte a byte', async () => {
    const png2k = criarImagemSintetica(2048, 1024, 'png', true)
    const jpgPequena = criarImagemSintetica(256, 256, 'jpeg', false)
    expect(pngTemAlfa(png2k)).toBe(true)

    const glbOrig = montarGlbSinteticoComDuasImagens(png2k, 'image/png', jpgPequena, 'image/jpeg')
    const pngReduzida = await redimensionarImagemBuffer(png2k, 'png', 1024, 512)
    expect(lerDimensoesImagem(pngReduzida)).toEqual({ largura: 1024, altura: 512, formato: 'png' })
    expect(pngTemAlfa(pngReduzida)).toBe(true)

    const glbMobile = reempacotarGlbComImagens(glbOrig, new Map([[0, pngReduzida]]))
    verificarPreservacaoNaoImagemGlb(glbOrig, glbMobile, new Set([0]))

    const inspec = inspecionarImagensGlbBuffer(glbMobile)
    expect(inspec.maxPx).toBe(1024)
    expect(inspec.imagens[0]).toMatchObject({ largura: 1024, altura: 512, mimeType: 'image/png' })
    expect(inspec.imagens[1]).toMatchObject({ largura: 256, altura: 256, mimeType: 'image/jpeg' })
    expect(inspec.imagens[1].bytes.equals(jpgPequena)).toBe(true)
  })
})

describe('assets-mobile: integração real com amostras do acervo, GLTFLoader e postura()', () => {
  it('reduz 2048→≤1024 px, não amplia/duplica ≤1024 px, mantém GLTFLoader+Meshopt e postura() íntegros e é incremental', async () => {
    const raiz = criarDirTemp('assets-mobile-int-')
    const copiar = (rel: string) => {
      const origem = join(process.cwd(), 'public', rel)
      const destino = join(raiz, 'public', rel)
      mkdirSync(dirname(destino), { recursive: true })
      copyFileSync(origem, destino)
      return destino
    }

    const amostrasModelos = [
      'modelos/frau_hug.glb',
      'modelos/baker_basket.glb',
      'modelos/casa1.glb',
      'modelos/yilmaz.glb',
      'modelos/anim/heroi.glb',
    ]
    const shasOriginais = new Map<string, string>()
    for (const rel of amostrasModelos) {
      const dst = copiar(rel)
      shasOriginais.set(rel, sha256Buffer(readFileSync(dst)))
    }
    // Textura solta real 512×512 (não deve ser ampliada nem duplicada)
    const dst512 = copiar('texturas/agua_normal1.jpg')
    shasOriginais.set('texturas/agua_normal1.jpg', sha256Buffer(readFileSync(dst512)))

    // Texturas sintéticas > 1024 px: JPEG 2048×1536 e PNG 2048×1024 com canal alfa
    const texJpg2k = join(raiz, 'public/texturas/sintetica_2k.jpg')
    const texPng2k = join(raiz, 'public/texturas/sintetica_alfa_2k.png')
    writeFileSync(texJpg2k, criarImagemSintetica(2048, 1536, 'jpeg', false))
    writeFileSync(texPng2k, criarImagemSintetica(2048, 1024, 'png', true))
    shasOriginais.set('texturas/sintetica_2k.jpg', sha256Buffer(readFileSync(texJpg2k)))
    shasOriginais.set('texturas/sintetica_alfa_2k.png', sha256Buffer(readFileSync(texPng2k)))

    // 1ª execução (fria): gera variantes para os 3 modelos 2K e as 2 texturas sintéticas 2K
    const corrida1 = await gerarAssetsMobile({ raiz })
    const m1 = corrida1.manifesto as ManifestoPerfisAssets
    expect(corrida1.estatisticas.variantesGeradas).toBe(5)
    expect(corrida1.estatisticas.variantesReaproveitadas).toBe(0)
    expect(m1.limiteTexturaMobilePx).toBe(1024)
    expect(m1.variantesMobile.modelos).toEqual(['baker_basket', 'casa1', 'frau_hug'])
    expect(m1.variantesMobile.texturas).toEqual(['sintetica_2k.jpg', 'sintetica_alfa_2k.png'])

    // (a) Imagens 2048 px caem para ≤ 1024 px e reduzem bytes drasticamente
    const porChave = new Map(m1.ativos.map(a => [a.chave, a]))
    const hug = porChave.get('frau_hug')!
    const basket = porChave.get('baker_basket')!
    const casa1 = porChave.get('casa1')!
    const jpg2k = porChave.get('sintetica_2k.jpg')!
    const png2k = porChave.get('sintetica_alfa_2k.png')!

    expect(hug.maxPxOriginal).toBe(2048)
    expect(hug.maxPxMobile).toBe(1024)
    expect(hug.bytesMobile).toBeLessThan(hug.bytesDesktop * 0.3)

    expect(basket.maxPxOriginal).toBe(2048)
    expect(basket.maxPxMobile).toBe(1024)
    expect(basket.bytesMobile).toBeLessThan(basket.bytesDesktop * 0.25)

    expect(casa1.maxPxOriginal).toBe(2048)
    expect(casa1.maxPxMobile).toBe(1024)
    expect(casa1.bytesMobile).toBeLessThan(casa1.bytesDesktop * 0.5)

    // Proporção preservada e canal alfa preservado nas texturas sintéticas
    expect(lerDimensoesImagem(readFileSync(join(raiz, 'public', jpg2k.mobile)))).toEqual({
      largura: 1024, altura: 768, formato: 'jpeg',
    })
    const pngMobBuf = readFileSync(join(raiz, 'public', png2k.mobile))
    expect(lerDimensoesImagem(pngMobBuf)).toEqual({ largura: 1024, altura: 512, formato: 'png' })
    expect(pngTemAlfa(pngMobBuf)).toBe(true)

    // (b) Ativos ≤ 1024 px ou sem imagem não são ampliados nem duplicados
    const yilmaz = porChave.get('yilmaz')!
    const animHeroi = porChave.get('anim/heroi')!
    const agua = porChave.get('agua_normal1.jpg')!
    expect(yilmaz).toMatchObject({ temVarianteMobile: false, mobile: 'modelos/yilmaz.glb', maxPxOriginal: 1024, maxPxMobile: 1024 })
    expect(animHeroi).toMatchObject({ temVarianteMobile: false, mobile: 'modelos/anim/heroi.glb', maxPxOriginal: 0, maxPxMobile: 0 })
    expect(agua).toMatchObject({ temVarianteMobile: false, mobile: 'texturas/agua_normal1.jpg', maxPxOriginal: 512, maxPxMobile: 512 })
    expect(existsSync(join(raiz, 'public/mobile/modelos/yilmaz.glb'))).toBe(false)
    expect(existsSync(join(raiz, 'public/mobile/modelos/anim/heroi.glb'))).toBe(false)
    expect(existsSync(join(raiz, 'public/mobile/texturas/agua_normal1.jpg'))).toBe(false)

    // Nenhum arquivo canônico (desktop) foi alterado
    for (const [rel, shaEsperado] of shasOriginais) {
      expect(sha256Buffer(readFileSync(join(raiz, 'public', rel))), rel).toBe(shaEsperado)
    }

    // 100% dos arquivos do perfil mobile respeitam teto ≤ 1024 px e partição Apple é disjunta
    expect(m1.ativos.every(a => a.maxPxMobile <= 1024)).toBe(true)
    const arqsDesktop = listarArquivosPerfil(m1, 'desktop')
    const arqsMobile = listarArquivosPerfil(m1, 'mobile')
    for (const f of m1.particao.exclusivosDesktop) expect(arqsMobile).not.toContain(f)
    for (const f of m1.particao.exclusivosMobile) expect(arqsDesktop).not.toContain(f)
    const res = resumoPerfis(m1)
    expect(res.economiaBytes).toBeGreaterThan(5_000_000)
    expect(res.maxPxMobile).toBe(1024)

    // 2ª execução consecutiva é 100% incremental (zero reprocessamento) e determinística
    const manifestoTexto1 = readFileSync(join(raiz, 'public/perfis-assets.json'), 'utf8')
    const corrida2 = await gerarAssetsMobile({ raiz })
    expect(corrida2.estatisticas.variantesGeradas).toBe(0)
    expect(corrida2.estatisticas.variantesReaproveitadas).toBe(5)
    expect(readFileSync(join(raiz, 'public/perfis-assets.json'), 'utf8')).toBe(manifestoTexto1)

    // --indice preserva manifesto existente sem perder hashes e --checar aprova
    gerarIndicePerfisAssets({ raiz })
    expect(readFileSync(join(raiz, 'public/perfis-assets.json'), 'utf8')).toBe(manifestoTexto1)
    expect(checarAssetsMobile({ raiz })).toEqual({ ok: true, erros: [], verificados: 8, variantesVerificadas: 5 })

    // (c) Todos os GLBs mobile carregam sem erro no GLTFLoader + MeshoptDecoder com geometria/esqueleto/animações idênticos
    for (const chave of ['frau_hug', 'baker_basket', 'casa1']) {
      const a = porChave.get(chave)!
      const [gOrig, gMob] = await Promise.all([
        carregarGlbThree(join(raiz, 'public', a.desktop)),
        carregarGlbThree(join(raiz, 'public', a.mobile)),
      ])
      expect(contarGeometria(gMob), chave).toEqual(contarGeometria(gOrig))
    }

    // (d) postura() passa em frau_hug mobile com os mesmos critérios e números do original
    const [posturaOrig, posturaMob] = await Promise.all([
      postura(join(raiz, 'public', hug.desktop)) as Promise<Record<string, { rostoGraus: number; pesGraus: number; separacaoPernas: number; peMaisBaixoM: [number, number] }>>,
      postura(join(raiz, 'public', hug.mobile)) as Promise<Record<string, { rostoGraus: number; pesGraus: number; separacaoPernas: number; peMaisBaixoM: [number, number] }>>,
    ])
    expect(Object.keys(posturaMob).sort()).toEqual(['Idle', 'Run', 'Walk'])
    expect(posturaMob).toEqual(posturaOrig)
    for (const [clip, m] of Object.entries(posturaMob)) {
      expect(m.rostoGraus, `${clip} rosto`).toBeLessThanOrEqual(35)
      expect(m.pesGraus, `${clip} pés`).toBeLessThanOrEqual(60)
      expect(m.separacaoPernas, `${clip} pernas`).toBeGreaterThanOrEqual(0.06)
      expect(m.peMaisBaixoM[0], `${clip} afunda`).toBeGreaterThanOrEqual(-0.02)
      expect(m.peMaisBaixoM[1], `${clip} flutua`).toBeLessThanOrEqual(clip === 'Run' ? 0.12 : 0.04)
    }

    // Integridade negativa: --checar acusa duplicação indevida de ativo ≤ 1024 px e remoção limpa órfãos
    copyFileSync(join(raiz, 'public/modelos/yilmaz.glb'), join(raiz, 'public/mobile/modelos/yilmaz.glb'))
    const checagemFalha = checarAssetsMobile({ raiz })
    expect(checagemFalha.ok).toBe(false)
    expect(checagemFalha.erros.some((e: string) => e.includes('yilmaz.glb'))).toBe(true)

    // Ao remover o ativo sintético original, o pipeline limpa tanto o órfão quanto a variante obsoleta
    unlinkSync(texJpg2k)
    const corrida3 = await gerarAssetsMobile({ raiz })
    expect(corrida3.estatisticas.variantesRemovidas).toBe(2) // yilmaz.glb órfão + sintetica_2k.jpg removida
    expect(existsSync(join(raiz, 'public/mobile/modelos/yilmaz.glb'))).toBe(false)
    expect(existsSync(join(raiz, 'public/mobile/texturas/sintetica_2k.jpg'))).toBe(false)
    expect(checarAssetsMobile({ raiz }).ok).toBe(true)

    // Valida também o fallback ffmpeg (quando instalado no ambiente)
    if ((detectarEncodersDisponiveis() as string[]).includes('ffmpeg')) {
      const pngReduzidaFfmpeg = await redimensionarImagemBuffer(readFileSync(texPng2k), 'png', 1024, 512, { encoder: 'ffmpeg' })
      expect(lerDimensoesImagem(pngReduzidaFfmpeg)).toEqual({ largura: 1024, altura: 512, formato: 'png' })
      expect(pngTemAlfa(pngReduzidaFfmpeg)).toBe(true)
    }
  }, 240_000)
})
