// Pipeline reprodutível de variantes mobile (texturas ≤ 1024 px) e manifesto de perfis.
//
// Varre `public/modelos/**/*.glb` e `public/texturas/**/*.{jpg,jpeg,png,webp}`:
// - Imagens embutidas em GLB > 1024 px são reduzidas preservando formato/proporção/alfa,
//   reempacotando apenas o buffer 0 (alinhado em 4 bytes) e atualizando `bufferViews` +
//   `extensions.EXT_meshopt_compression` sem tocar em malhas, quantização, ossos ou animações.
// - Texturas soltas > 1024 px são reduzidas preservando formato/proporção/alfa.
// - Ativos com todas as imagens ≤ 1024 px (ou sem imagem) nunca são ampliados nem duplicados.
// - Saída gitignored em `public/mobile/` e `public/perfis-assets.json` (copiados para `dist/`).
//
// Uso:
//   node scripts/assets-mobile.mjs              gera variantes incrementais + public/perfis-assets.json
//   node scripts/assets-mobile.mjs --indice     scan rápido de cabeçalhos → public/perfis-assets.json (<200 ms)
//   node scripts/assets-mobile.mjs --checar     verifica manifesto, integridade e teto ≤ 1024 px
//   node scripts/assets-mobile.mjs --json       imprime o manifesto (ou resultado de --checar) em JSON
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  closeSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { cpus, tmpdir } from 'node:os'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const VERSAO_PIPELINE = 1
export const LIMITE_TEXTURA_MOBILE_PX = 1024
export const QUALIDADE_JPEG = 82
export const QUALIDADE_WEBP = 82

const GLB_MAGIC = 0x46546c67 // 'glTF'
const GLB_VERSION = 2
const CHUNK_JSON = 0x4e4f534a // 'JSON'
const CHUNK_BIN = 0x004e4942 // 'BIN\0'

const EXT_TEXTURA_RE = /\.(jpe?g|png|webp)$/i
const EXT_MODELO_RE = /\.glb$/i
const PROBE_BYTES = 65_536

// Comparação determinística independente de locale do SO.
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

function toPosix(p) {
  return p.replace(/\\/g, '/')
}

function align4(n) {
  return (n + 3) & ~3
}

export function sha256Buffer(buf) {
  return createHash('sha256').update(buf).digest('hex')
}

export function sha256Arquivo(caminho) {
  return sha256Buffer(readFileSync(caminho))
}

function gravarAtomico(caminho, conteudo) {
  mkdirSync(dirname(caminho), { recursive: true })
  const tmp = `${caminho}.tmp-${process.pid}-${Math.random().toString(36).slice(2, 10)}`
  try {
    writeFileSync(tmp, conteudo)
    renameSync(tmp, caminho)
  } catch (err) {
    try { unlinkSync(tmp) } catch { /* já removido */ }
    throw err
  }
}

/**
 * Calcula dimensões alvo para reduzir uma imagem até `limitePx` no lado maior,
 * mantendo a proporção e nunca ampliando imagens ≤ `limitePx`.
 */
export function calcularDimensoesAlvo(largura, altura, limitePx = LIMITE_TEXTURA_MOBILE_PX) {
  if (!(largura > 0 && altura > 0)) return { largura: 0, altura: 0, redimensionar: false }
  const maior = Math.max(largura, altura)
  if (maior <= limitePx) return { largura, altura, redimensionar: false }
  const escala = limitePx / maior
  return {
    largura: Math.max(1, Math.round(largura * escala)),
    altura: Math.max(1, Math.round(altura * escala)),
    redimensionar: true,
  }
}

export function formatoParaMime(formato) {
  if (formato === 'jpeg') return 'image/jpeg'
  if (formato === 'png') return 'image/png'
  if (formato === 'webp') return 'image/webp'
  return 'application/octet-stream'
}

export function mimeOuExtParaFormato(mimeType, caminho = '') {
  const m = String(mimeType ?? '').toLowerCase()
  if (m === 'image/jpeg' || m === 'image/jpg') return 'jpeg'
  if (m === 'image/png') return 'png'
  if (m === 'image/webp') return 'webp'
  const ext = extname(caminho).toLowerCase()
  if (ext === '.jpg' || ext === '.jpeg') return 'jpeg'
  if (ext === '.png') return 'png'
  if (ext === '.webp') return 'webp'
  return null
}

/** Detecta se um buffer PNG possui canal alfa (colorType 4/6 ou chunk tRNS). */
export function pngTemAlfa(buf) {
  if (!buf || buf.length < 26) return false
  if (buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) return false
  const colorType = buf[25]
  if (colorType === 4 || colorType === 6) return true
  let off = 8
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off)
    const tipo = buf.subarray(off + 4, off + 8).toString('ascii')
    if (tipo === 'tRNS') return true
    if (tipo === 'IDAT' || tipo === 'IEND') break
    off += 12 + len
  }
  return false
}

/**
 * Lê largura, altura e formato de um buffer PNG, JPEG ou WebP em Node puro.
 * Retorna `null` se o buffer estiver incompleto (ex.: cabeçalho JPEG > PROBE_BYTES) ou formato desconhecido.
 */
export function lerDimensoesImagem(buf) {
  if (!buf || buf.length < 12) return null

  // PNG: assinatura de 8 bytes + chunk IHDR (largura em 16..19, altura em 20..23)
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a &&
    buf.subarray(12, 16).toString('ascii') === 'IHDR'
  ) {
    const largura = buf.readUInt32BE(16)
    const altura = buf.readUInt32BE(20)
    return largura > 0 && altura > 0 ? { largura, altura, formato: 'png' } : null
  }

  // WebP: RIFF <size> WEBP + chunks VP8 / VP8L / VP8X
  if (
    buf.length >= 20 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    let off = 12
    while (off + 8 <= buf.length) {
      const fourcc = buf.subarray(off, off + 4).toString('ascii')
      const chunkSize = buf.readUInt32LE(off + 4)
      const dataOff = off + 8
      if (fourcc === 'VP8X') {
        if (dataOff + 10 > buf.length) return null
        const largura = (buf[dataOff + 4] | (buf[dataOff + 5] << 8) | (buf[dataOff + 6] << 16)) + 1
        const altura = (buf[dataOff + 7] | (buf[dataOff + 8] << 8) | (buf[dataOff + 9] << 16)) + 1
        return { largura, altura, formato: 'webp' }
      }
      if (fourcc === 'VP8 ') {
        if (dataOff + 10 > buf.length) return null
        if (buf[dataOff + 3] === 0x9d && buf[dataOff + 4] === 0x01 && buf[dataOff + 5] === 0x2a) {
          const largura = buf.readUInt16LE(dataOff + 6) & 0x3fff
          const altura = buf.readUInt16LE(dataOff + 8) & 0x3fff
          return largura > 0 && altura > 0 ? { largura, altura, formato: 'webp' } : null
        }
      }
      if (fourcc === 'VP8L') {
        if (dataOff + 5 > buf.length) return null
        if (buf[dataOff] === 0x2f) {
          const bits = buf.readUInt32LE(dataOff + 1)
          const largura = (bits & 0x3fff) + 1
          const altura = ((bits >>> 14) & 0x3fff) + 1
          return { largura, altura, formato: 'webp' }
        }
      }
      // Chunks RIFF têm alinhamento em 2 bytes
      off = dataOff + chunkSize + (chunkSize & 1)
    }
    return null
  }

  // JPEG: SOI (FF D8) seguido de marcadores até um SOF (C0..CF exceto C4, C8, CC)
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let off = 2
    while (off + 1 < buf.length) {
      // Avança até 0xFF
      if (buf[off] !== 0xff) { off++; continue }
      // Pula bytes de preenchimento 0xFF repetidos
      while (off < buf.length && buf[off] === 0xff) off++
      if (off >= buf.length) return null
      const marcador = buf[off++]
      // Marcadores sem payload
      if (marcador === 0x00 || marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd8)) continue
      // EOI / SOS: fim dos metadados de quadro
      if (marcador === 0xd9 || marcador === 0xda) return null
      if (off + 2 > buf.length) return null
      const segLen = buf.readUInt16BE(off)
      if (segLen < 2) return null
      const ehSof =
        (marcador >= 0xc0 && marcador <= 0xc3) ||
        (marcador >= 0xc5 && marcador <= 0xc7) ||
        (marcador >= 0xc9 && marcador <= 0xcb) ||
        (marcador >= 0xcd && marcador <= 0xcf)
      if (ehSof) {
        if (off + 7 > buf.length) return null
        const altura = buf.readUInt16BE(off + 3)
        const largura = buf.readUInt16BE(off + 5)
        return largura > 0 && altura > 0 ? { largura, altura, formato: 'jpeg' } : null
      }
      off += segLen
    }
    return null
  }

  return null
}

/** Lê dimensões de uma textura solta lendo só o cabeçalho (com fallback para leitura inteira se precisar). */
export function lerDimensoesArquivoImagem(caminho) {
  const tamanho = statSync(caminho).size
  if (tamanho === 0) throw new Error(`Arquivo de imagem vazio: ${caminho}`)
  const fd = openSync(caminho, 'r')
  try {
    const tamProbe = Math.min(PROBE_BYTES, tamanho)
    const probe = Buffer.alloc(tamProbe)
    readSync(fd, probe, 0, tamProbe, 0)
    const dim = lerDimensoesImagem(probe)
    if (dim) return dim
  } finally {
    closeSync(fd)
  }
  // Fallback raro (ex.: JPEG com bloco EXIF/ICC > 64 KB antes do SOF)
  const full = readFileSync(caminho)
  const dim = lerDimensoesImagem(full)
  if (!dim) throw new Error(`Não foi possível ler dimensões da imagem: ${caminho}`)
  return dim
}

/** Analisa um buffer GLB 2.0 completo em memória. */
export function lerGlb(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 20) {
    throw new Error('GLB inválido: arquivo menor que o cabeçalho mínimo')
  }
  const magic = buf.readUInt32LE(0)
  const version = buf.readUInt32LE(4)
  const totalLength = buf.readUInt32LE(8)
  if (magic !== GLB_MAGIC) throw new Error(`GLB inválido: magic 0x${magic.toString(16)}`)
  if (version !== GLB_VERSION) throw new Error(`GLB inválido: versão ${version} (esperada 2)`)
  if (totalLength > buf.length) throw new Error(`GLB truncado: cabeçalho declara ${totalLength} B, arquivo tem ${buf.length} B`)

  let offset = 12
  let json = null
  let bin = Buffer.alloc(0)
  let temBin = false
  const extraChunks = []

  while (offset < totalLength) {
    if (offset + 8 > totalLength) throw new Error(`GLB inválido: chunk truncado em ${offset}`)
    const chunkLength = buf.readUInt32LE(offset)
    const chunkType = buf.readUInt32LE(offset + 4)
    const dataStart = offset + 8
    const dataEnd = dataStart + chunkLength
    if (dataEnd > totalLength) throw new Error(`GLB inválido: dados do chunk ultrapassam fim do arquivo`)
    const data = buf.subarray(dataStart, dataEnd)
    if (chunkType === CHUNK_JSON && json === null) {
      json = JSON.parse(data.toString('utf8'))
    } else if (chunkType === CHUNK_BIN && !temBin) {
      bin = data
      temBin = true
    } else {
      extraChunks.push({ type: chunkType, data })
    }
    offset = dataEnd
  }

  if (!json) throw new Error('GLB inválido: chunk JSON ausente')
  return { json, bin, temBin, extraChunks }
}

/**
 * Inspeciona cabeçalhos de um GLB diretamente do disco (sem ler malhas/imagens inteiras),
 * retornando metadados das imagens embutidas e o maior lado encontrado (0 se não há imagens).
 */
export function inspecionarCabecalhoGlbArquivo(caminho) {
  const tamanho = statSync(caminho).size
  if (tamanho < 20) throw new Error(`GLB inválido (muito pequeno): ${caminho}`)
  const fd = openSync(caminho, 'r')
  try {
    const hdr = Buffer.alloc(20)
    readSync(fd, hdr, 0, 20, 0)
    const magic = hdr.readUInt32LE(0)
    const version = hdr.readUInt32LE(4)
    const totalLength = hdr.readUInt32LE(8)
    const jsonLen = hdr.readUInt32LE(12)
    const jsonType = hdr.readUInt32LE(16)
    if (magic !== GLB_MAGIC || version !== GLB_VERSION || jsonType !== CHUNK_JSON || totalLength > tamanho) {
      throw new Error(`Cabeçalho GLB inválido em ${caminho}`)
    }
    const jsonBuf = Buffer.alloc(jsonLen)
    readSync(fd, jsonBuf, 0, jsonLen, 20)
    const json = JSON.parse(jsonBuf.toString('utf8'))

    const imagens = []
    const imagesList = json.images ?? []
    if (imagesList.length === 0) return { maxPx: 0, imagens }

    // Localiza chunk BIN (logo após o chunk JSON)
    const binHeaderOff = 20 + jsonLen
    let binDataOff = -1
    let binLen = 0
    if (binHeaderOff + 8 <= totalLength) {
      const binHdr = Buffer.alloc(8)
      readSync(fd, binHdr, 0, 8, binHeaderOff)
      if (binHdr.readUInt32LE(4) === CHUNK_BIN) {
        binLen = binHdr.readUInt32LE(0)
        binDataOff = binHeaderOff + 8
      }
    }

    const cacheBv = new Map()
    for (let i = 0; i < imagesList.length; i++) {
      const img = imagesList[i]
      if (img.bufferView == null) continue
      const bvIdx = img.bufferView
      const bv = json.bufferViews?.[bvIdx]
      if (!bv || bv.buffer !== 0 || binDataOff < 0) continue
      const bvOff = bv.byteOffset ?? 0
      const bvLen = bv.byteLength
      if (bvOff + bvLen > binLen) {
        throw new Error(`GLB inválido (${caminho}): bufferView ${bvIdx} ultrapassa o chunk BIN`)
      }
      let dim = cacheBv.get(bvIdx)
      if (!dim) {
        const tamProbe = Math.min(PROBE_BYTES, bvLen)
        const probe = Buffer.alloc(tamProbe)
        readSync(fd, probe, 0, tamProbe, binDataOff + bvOff)
        dim = lerDimensoesImagem(probe)
        if (!dim && bvLen > tamProbe) {
          const full = Buffer.alloc(bvLen)
          readSync(fd, full, 0, bvLen, binDataOff + bvOff)
          dim = lerDimensoesImagem(full)
        }
        if (!dim) throw new Error(`Imagem embutida ilegível no GLB ${caminho} (image=${i}, bv=${bvIdx})`)
        cacheBv.set(bvIdx, dim)
      }
      imagens.push({
        imageIndex: i,
        bufferViewIndex: bvIdx,
        mimeType: img.mimeType ?? formatoParaMime(dim.formato),
        formato: dim.formato,
        largura: dim.largura,
        altura: dim.altura,
        byteLength: bvLen,
      })
    }

    const maxPx = imagens.reduce((m, im) => Math.max(m, im.largura, im.altura), 0)
    return { maxPx, imagens }
  } finally {
    closeSync(fd)
  }
}

function contarGeometriaGltfJson(json) {
  const meshes = Array.isArray(json.meshes) ? json.meshes : []
  const accessors = Array.isArray(json.accessors) ? json.accessors : []
  const nodes = Array.isArray(json.nodes) ? json.nodes : []
  const meshStats = meshes.map(mesh => {
    const prims = Array.isArray(mesh?.primitives) ? mesh.primitives : []
    let triangulos = 0
    for (const p of prims) {
      const modo = p?.mode ?? 4
      const accIdx = p?.indices != null ? p.indices : p?.attributes?.POSITION
      const count = accIdx != null ? (accessors[accIdx]?.count ?? 0) : 0
      if (modo === 4) triangulos += Math.floor(count / 3)
      else if (modo === 5 || modo === 6) triangulos += Math.max(0, count - 2)
    }
    return { triangulos, drawCalls: prims.length }
  })

  // Conta referências de nós na cena padrão (ou em todos os nós se `scenes` estiver ausente)
  const usosPorMalha = new Map()
  let nosComMalha = 0
  if (nodes.length > 0) {
    const cenaPadrao = Array.isArray(json.scenes) ? json.scenes[json.scene ?? 0] : null
    const raizes = Array.isArray(cenaPadrao?.nodes) ? cenaPadrao.nodes : nodes.map((_, i) => i)
    const pilha = [...raizes]
    const visitados = new Set()
    while (pilha.length > 0) {
      const idx = pilha.pop()
      if (visitados.has(idx)) continue
      visitados.add(idx)
      const n = nodes[idx]
      if (!n) continue
      if (typeof n.mesh === 'number' && n.mesh >= 0 && n.mesh < meshStats.length) {
        usosPorMalha.set(n.mesh, (usosPorMalha.get(n.mesh) ?? 0) + 1)
        nosComMalha++
      }
      if (Array.isArray(n.children)) {
        for (const ch of n.children) pilha.push(ch)
      }
    }
  }

  let triangulos = 0
  let drawCalls = 0
  if (nodes.length > 0 || Array.isArray(json.scenes)) {
    for (const [mIdx, usos] of usosPorMalha.entries()) {
      triangulos += meshStats[mIdx].triangulos * usos
      drawCalls += meshStats[mIdx].drawCalls * usos
    }
  } else {
    for (const st of meshStats) {
      triangulos += st.triangulos
      drawCalls += st.drawCalls
    }
  }

  return {
    triangulos,
    drawCalls,
    malhas: meshes.length,
    nosComMalha,
  }
}

/** Inspeciona triângulos, draw calls (primitivas), bytes e imagens embutidas de um GLB em memória. */
export function inspecionarGeometriaGlbBuffer(buf) {
  const { json, maxPx, imagens } = inspecionarImagensGlbBuffer(buf)
  const geo = contarGeometriaGltfJson(json)
  return {
    ...geo,
    bytes: buf.length,
    maxPx,
    imagens: imagens.map(({ bytes: _bytes, ...meta }) => meta),
  }
}

/** Inspeciona triângulos, draw calls, bytes e imagens embutidas de um GLB em disco (lê só cabeçalhos + JSON). */
export function inspecionarGeometriaGlbArquivo(caminho) {
  const tamanho = statSync(caminho).size
  if (tamanho < 20) throw new Error(`GLB inválido (muito pequeno): ${caminho}`)
  const fd = openSync(caminho, 'r')
  let json
  try {
    const hdr = Buffer.alloc(20)
    readSync(fd, hdr, 0, 20, 0)
    const magic = hdr.readUInt32LE(0)
    const version = hdr.readUInt32LE(4)
    const totalLength = hdr.readUInt32LE(8)
    const jsonLen = hdr.readUInt32LE(12)
    const jsonType = hdr.readUInt32LE(16)
    if (magic !== GLB_MAGIC || version !== GLB_VERSION || jsonType !== CHUNK_JSON || totalLength > tamanho) {
      throw new Error(`Cabeçalho GLB inválido em ${caminho}`)
    }
    const jsonBuf = Buffer.alloc(jsonLen)
    readSync(fd, jsonBuf, 0, jsonLen, 20)
    json = JSON.parse(jsonBuf.toString('utf8'))
  } finally {
    closeSync(fd)
  }
  const { maxPx, imagens } = inspecionarCabecalhoGlbArquivo(caminho)
  const geo = contarGeometriaGltfJson(json)
  return {
    ...geo,
    bytes: tamanho,
    maxPx,
    imagens,
  }
}

/** Inspeciona imagens embutidas em um GLB já carregado em memória. */
export function inspecionarImagensGlbBuffer(buf) {
  const { json, bin } = lerGlb(buf)
  const imagens = []
  const cacheBv = new Map()
  for (let i = 0; i < (json.images?.length ?? 0); i++) {
    const img = json.images[i]
    if (img.bufferView == null) continue
    const bvIdx = img.bufferView
    const bv = json.bufferViews?.[bvIdx]
    if (!bv || bv.buffer !== 0) continue
    const bvOff = bv.byteOffset ?? 0
    const bvLen = bv.byteLength
    const bytes = bin.subarray(bvOff, bvOff + bvLen)
    let dim = cacheBv.get(bvIdx)
    if (!dim) {
      dim = lerDimensoesImagem(bytes)
      if (!dim) throw new Error(`Imagem embutida ilegível no GLB (image=${i}, bv=${bvIdx})`)
      cacheBv.set(bvIdx, dim)
    }
    imagens.push({
      imageIndex: i,
      bufferViewIndex: bvIdx,
      mimeType: img.mimeType ?? formatoParaMime(dim.formato),
      formato: dim.formato,
      largura: dim.largura,
      altura: dim.altura,
      byteLength: bvLen,
      bytes,
    })
  }
  const maxPx = imagens.reduce((m, im) => Math.max(m, im.largura, im.altura), 0)
  return { json, bin, maxPx, imagens }
}

/**
 * Reempacota cirurgicamente o GLB substituindo apenas os `bufferViews` listados em
 * `substituicoesPorBufferView` (Map<bufferViewIndex, Buffer>).
 *
 * Preserva 100% byte a byte todas as fatias de malhas, quantização, ossos, pele e animações
 * (tanto `bv.buffer === 0` quanto `bv.extensions.EXT_meshopt_compression.buffer === 0`),
 * realinhando todas as fatias do `buffer 0` em múltiplos de 4 bytes.
 */
export function reempacotarGlbComImagens(origBuf, substituicoesPorBufferView) {
  if (!substituicoesPorBufferView || substituicoesPorBufferView.size === 0) return origBuf
  const { json: origJson, bin, temBin, extraChunks } = lerGlb(origBuf)
  if (!temBin || !Array.isArray(origJson.buffers) || origJson.buffers.length === 0) {
    throw new Error('GLB não possui chunk BIN / buffers[0] para reempacotar')
  }
  if (origJson.buffers[0]?.uri) {
    throw new Error('buffers[0] possui URI externa; reempacotamento binário espera buffer GLB embutido')
  }

  const json = structuredClone(origJson)
  const bufferViews = json.bufferViews ?? []

  // Coleta todas as referências ao buffer 0 (diretas e EXT_meshopt_compression).
  const substituidas = []
  const preservadas = []
  const faixasSubstituidasOrig = []

  for (let i = 0; i < bufferViews.length; i++) {
    const bv = bufferViews[i]
    const mext = bv.extensions?.EXT_meshopt_compression
    const ehSubstituida = substituicoesPorBufferView.has(i)

    if (ehSubstituida) {
      if (bv.buffer !== 0) {
        throw new Error(`bufferView ${i} de imagem não aponta para buffer 0`)
      }
      if (mext) {
        throw new Error(`bufferView ${i} de imagem possui EXT_meshopt_compression inesperado`)
      }
      const origStart = bv.byteOffset ?? 0
      const origLen = bv.byteLength
      const newBytes = substituicoesPorBufferView.get(i)
      substituidas.push({
        kind: 'replaced',
        bvIndex: i,
        origStart,
        origEnd: origStart + origLen,
        newBytes,
        target: bv,
      })
      faixasSubstituidasOrig.push([origStart, origStart + origLen, i])
    } else if (bv.buffer === 0) {
      const origStart = bv.byteOffset ?? 0
      const origLen = bv.byteLength
      preservadas.push({
        origStart,
        origLen,
        origEnd: origStart + origLen,
        bvIndex: i,
        target: bv,
      })
    }

    if (mext && mext.buffer === 0) {
      const origStart = mext.byteOffset ?? 0
      const origLen = mext.byteLength
      preservadas.push({
        origStart,
        origLen,
        origEnd: origStart + origLen,
        bvIndex: i,
        target: mext,
      })
    }
  }

  // Garante que nenhuma fatia preservada sobrepõe os bytes de uma imagem substituída.
  for (const p of preservadas) {
    for (const [s0, s1, bvIdx] of faixasSubstituidasOrig) {
      if (p.origStart < s1 && p.origEnd > s0) {
        throw new Error(`Fatia preservada (bv ${p.bvIndex}) sobrepõe imagem substituída (bv ${bvIdx})`)
      }
    }
  }

  // Agrupa fatias preservadas que eventualmente se sobreponham ou compartilhem o mesmo intervalo.
  preservadas.sort((a, b) => a.origStart - b.origStart || b.origLen - a.origLen || a.bvIndex - b.bvIndex)
  const blocosPreservados = []
  for (const p of preservadas) {
    const ultimo = blocosPreservados.at(-1)
    if (ultimo && p.origStart < ultimo.origEnd) {
      ultimo.origEnd = Math.max(ultimo.origEnd, p.origEnd)
      ultimo.refs.push(p)
    } else {
      blocosPreservados.push({
        kind: 'preserved',
        bvIndex: p.bvIndex,
        origStart: p.origStart,
        origEnd: p.origEnd,
        refs: [p],
      })
    }
  }

  // Ordena todas as fatias pela posição original para manter layout determinístico.
  const itens = [...substituidas, ...blocosPreservados].sort(
    (a, b) => a.origStart - b.origStart || a.bvIndex - b.bvIndex,
  )

  const partes = []
  let cursor = 0

  for (const item of itens) {
    const alinhado = align4(cursor)
    if (alinhado > cursor) {
      partes.push(Buffer.alloc(alinhado - cursor))
      cursor = alinhado
    }
    if (item.kind === 'replaced') {
      item.target.byteOffset = cursor
      item.target.byteLength = item.newBytes.length
      partes.push(item.newBytes)
      cursor += item.newBytes.length
    } else {
      const dados = bin.subarray(item.origStart, item.origEnd)
      const novoInicio = cursor
      for (const ref of item.refs) {
        ref.target.byteOffset = novoInicio + (ref.origStart - item.origStart)
        // byteLength preservado exatamente
      }
      partes.push(dados)
      cursor += dados.length
    }
  }

  const binAlinhado = align4(cursor)
  if (binAlinhado > cursor) {
    partes.push(Buffer.alloc(binAlinhado - cursor))
    cursor = binAlinhado
  }

  const novoBin = Buffer.concat(partes, cursor)
  json.buffers[0].byteLength = novoBin.length

  const jsonRaw = Buffer.from(JSON.stringify(json), 'utf8')
  const jsonPad = align4(jsonRaw.length) - jsonRaw.length
  const jsonChunkData = jsonPad > 0 ? Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonRaw

  let extraBytes = 0
  for (const ch of extraChunks) extraBytes += 8 + ch.data.length
  const totalLength = 12 + 8 + jsonChunkData.length + 8 + novoBin.length + extraBytes

  const header = Buffer.alloc(12)
  header.writeUInt32LE(GLB_MAGIC, 0)
  header.writeUInt32LE(GLB_VERSION, 4)
  header.writeUInt32LE(totalLength, 8)

  const jsonHdr = Buffer.alloc(8)
  jsonHdr.writeUInt32LE(jsonChunkData.length, 0)
  jsonHdr.writeUInt32LE(CHUNK_JSON, 4)

  const binHdr = Buffer.alloc(8)
  binHdr.writeUInt32LE(novoBin.length, 0)
  binHdr.writeUInt32LE(CHUNK_BIN, 4)

  const chunksSaida = [header, jsonHdr, jsonChunkData, binHdr, novoBin]
  for (const ch of extraChunks) {
    const chHdr = Buffer.alloc(8)
    chHdr.writeUInt32LE(ch.data.length, 0)
    chHdr.writeUInt32LE(ch.type, 4)
    chunksSaida.push(chHdr, ch.data)
  }

  const resultado = Buffer.concat(chunksSaida, totalLength)
  verificarPreservacaoNaoImagemGlb(origBuf, resultado, new Set(substituicoesPorBufferView.keys()))
  return resultado
}

/**
 * Verifica que todas as fatias não-substituídas do `buffer 0` (incluindo `EXT_meshopt_compression`
 * e eventuais imagens ≤ 1024 px preservadas) e metadados estruturais são idênticos byte a byte.
 */
export function verificarPreservacaoNaoImagemGlb(origBuf, novoBuf, bvsSubstituidos = null) {
  const a = lerGlb(origBuf)
  const b = lerGlb(novoBuf)

  const imgBvsA = new Set((a.json.images ?? []).map(im => im.bufferView).filter(x => x != null))
  const imgBvsB = new Set((b.json.images ?? []).map(im => im.bufferView).filter(x => x != null))
  if (imgBvsA.size !== imgBvsB.size) {
    throw new Error('Divergência na quantidade de bufferViews de imagens após reempacotamento')
  }
  const ignorarBvs = bvsSubstituidos ?? imgBvsA
  const bvsA = a.json.bufferViews ?? []
  const bvsB = b.json.bufferViews ?? []
  if (bvsA.length !== bvsB.length) {
    throw new Error(`Quantidade de bufferViews mudou (${bvsA.length} → ${bvsB.length})`)
  }

  for (let i = 0; i < bvsA.length; i++) {
    const bvA = bvsA[i]
    const bvB = bvsB[i]
    if (bvA.buffer === 0 && !ignorarBvs.has(i)) {
      if (bvA.byteLength !== bvB.byteLength) {
        throw new Error(`bufferView ${i} preservado mudou de tamanho (${bvA.byteLength} → ${bvB.byteLength})`)
      }
      const sA = a.bin.subarray(bvA.byteOffset ?? 0, (bvA.byteOffset ?? 0) + bvA.byteLength)
      const sB = b.bin.subarray(bvB.byteOffset ?? 0, (bvB.byteOffset ?? 0) + bvB.byteLength)
      if (!sA.equals(sB)) throw new Error(`bufferView ${i} preservado teve bytes alterados`)
    }
    const mA = bvA.extensions?.EXT_meshopt_compression
    const mB = bvB.extensions?.EXT_meshopt_compression
    if (mA || mB) {
      if (!mA || !mB) throw new Error(`EXT_meshopt_compression divergiu em bufferView ${i}`)
      if (mA.byteLength !== mB.byteLength || mA.buffer !== mB.buffer || mA.mode !== mB.mode || mA.filter !== mB.filter || mA.count !== mB.count || mA.byteStride !== mB.byteStride) {
        throw new Error(`Metadados EXT_meshopt_compression alterados em bufferView ${i}`)
      }
      if (mA.buffer === 0) {
        const sA = a.bin.subarray(mA.byteOffset ?? 0, (mA.byteOffset ?? 0) + mA.byteLength)
        const sB = b.bin.subarray(mB.byteOffset ?? 0, (mB.byteOffset ?? 0) + mB.byteLength)
        if (!sA.equals(sB)) throw new Error(`Payload EXT_meshopt_compression alterado em bufferView ${i}`)
      }
    }
  }

  for (const campo of ['meshes', 'accessors', 'skins', 'animations', 'nodes', 'materials', 'textures', 'samplers', 'extensionsUsed', 'extensionsRequired']) {
    if (JSON.stringify(a.json[campo]) !== JSON.stringify(b.json[campo])) {
      throw new Error(`Estrutura glTF "${campo}" alterada indevidamente`)
    }
  }
  if (JSON.stringify((a.json.buffers ?? []).slice(1)) !== JSON.stringify((b.json.buffers ?? []).slice(1))) {
    throw new Error('buffers[1..] alterados indevidamente')
  }
}

// ---------- Detecção e execução de encoders (magick → convert → ffmpeg → sips) ----------

let cacheEncoders = null

function testarComando(cmd, args, regexSaida = null) {
  try {
    const out = execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    return regexSaida ? regexSaida.test(out) : true
  } catch {
    return false
  }
}

/** Lista encoders disponíveis em ordem de prioridade: `magick` → `convert` → `ffmpeg` → `sips`. */
export function detectarEncodersDisponiveis({ ignorarCache = false } = {}) {
  if (!ignorarCache && cacheEncoders) return [...cacheEncoders]
  const lista = []
  if (testarComando('magick', ['-version'], /ImageMagick/i)) lista.push('magick')
  if (testarComando('convert', ['-version'], /ImageMagick/i)) lista.push('convert')
  if (testarComando('ffmpeg', ['-version'], /ffmpeg/i)) lista.push('ffmpeg')
  if (process.platform === 'darwin' && testarComando('sips', ['--help'])) lista.push('sips')
  cacheEncoders = lista
  return [...lista]
}

export function selecionarEncoder(preferido = null) {
  const disponiveis = detectarEncodersDisponiveis()
  if (preferido) {
    if (!disponiveis.includes(preferido)) {
      throw new Error(`Encoder solicitado "${preferido}" não está disponível (encontrados: ${disponiveis.join(', ') || 'nenhum'})`)
    }
    return preferido
  }
  if (disponiveis.length === 0) {
    throw new Error('Nenhum encoder de imagem disponível (esperado: magick, convert, ffmpeg ou sips)')
  }
  return disponiveis[0]
}

function executarSpawnBuffer(cmd, args, inputBuf, envExtra = {}) {
  return new Promise((ok, rejeitar) => {
    const filho = spawn(cmd, args, {
      stdio: [inputBuf ? 'pipe' : 'ignore', 'pipe', 'pipe'],
      env: { ...process.env, ...envExtra },
    })
    const saida = []
    const erros = []
    filho.stdout.on('data', d => saida.push(d))
    filho.stderr.on('data', d => erros.push(d))
    filho.on('error', rejeitar)
    filho.on('close', code => {
      if (code === 0) ok(Buffer.concat(saida))
      else rejeitar(new Error(`${cmd} saiu com código ${code}: ${Buffer.concat(erros).toString('utf8').trim()}`))
    })
    if (inputBuf) {
      filho.stdin.on('error', () => { /* processo já encerrado */ })
      filho.stdin.end(inputBuf)
    }
  })
}

function argsImageMagick(formato, largura, altura) {
  const dim = `${largura}x${altura}!`
  if (formato === 'jpeg') {
    return [
      `${formato}:-`,
      '-strip',
      '-resize', dim,
      '-sampling-factor', '4:2:0',
      '-quality', String(QUALIDADE_JPEG),
      '-interlace', 'None',
      'jpeg:-',
    ]
  }
  if (formato === 'png') {
    return [
      'png:-',
      '-strip',
      '-define', 'png:exclude-chunk=date,tIME,tEXt,zTXt,iTXt',
      '-resize', dim,
      'png:-',
    ]
  }
  if (formato === 'webp') {
    return [
      'webp:-',
      '-strip',
      '-resize', dim,
      '-quality', String(QUALIDADE_WEBP),
      'webp:-',
    ]
  }
  throw new Error(`Formato de imagem não suportado: ${formato}`)
}

/**
 * Redimensiona uma imagem em buffer preservando o formato (`jpeg`, `png`, `webp`),
 * a proporção exata (`largura`×`altura`) e o canal alfa em PNG/WebP.
 */
export async function redimensionarImagemBuffer(buf, formato, largura, altura, { encoder = null } = {}) {
  const enc = selecionarEncoder(encoder)
  if (enc === 'magick' || enc === 'convert') {
    return executarSpawnBuffer(enc, argsImageMagick(formato, largura, altura), buf, { MAGICK_THREAD_LIMIT: '1' })
  }

  // ffmpeg e sips operam com arquivos temporários para suportar todos os formatos sem limitações de pipe.
  const dirTmp = mkdtempSync(join(tmpdir(), 'assets-mobile-'))
  const ext = formato === 'jpeg' ? 'jpg' : formato
  const ent = join(dirTmp, `in.${ext}`)
  const sai = join(dirTmp, `out.${ext}`)
  try {
    writeFileSync(ent, buf)
    if (enc === 'ffmpeg') {
      let args
      if (formato === 'jpeg') {
        args = ['-y', '-v', 'error', '-i', ent, '-vf', `scale=${largura}:${altura}:flags=lanczos`, '-pix_fmt', 'yuvj420p', '-q:v', '4', '-map_metadata', '-1', sai]
      } else if (formato === 'png') {
        const vf = pngTemAlfa(buf)
          ? `format=rgba,scale=${largura}:${altura}:flags=lanczos`
          : `scale=${largura}:${altura}:flags=lanczos`
        args = ['-y', '-v', 'error', '-i', ent, '-vf', vf, '-map_metadata', '-1', sai]
      } else if (formato === 'webp') {
        args = ['-y', '-v', 'error', '-i', ent, '-vf', `scale=${largura}:${altura}:flags=lanczos`, '-quality', String(QUALIDADE_WEBP), '-map_metadata', '-1', sai]
      } else {
        throw new Error(`Formato não suportado no ffmpeg: ${formato}`)
      }
      await executarSpawnBuffer('ffmpeg', args, null)
      return readFileSync(sai)
    }
    if (enc === 'sips') {
      if (formato === 'webp') {
        throw new Error('Encoder sips não suporta escrita de WebP; instale ImageMagick (magick/convert) ou ffmpeg')
      }
      const args = formato === 'jpeg'
        ? ['-z', String(altura), String(largura), '-s', 'format', 'jpeg', '-s', 'formatOptions', String(QUALIDADE_JPEG), ent, '--out', sai]
        : ['-z', String(altura), String(largura), '-s', 'format', 'png', ent, '--out', sai]
      await executarSpawnBuffer('sips', args, null)
      return readFileSync(sai)
    }
    throw new Error(`Encoder desconhecido: ${enc}`)
  } finally {
    rmSync(dirTmp, { recursive: true, force: true })
  }
}

// ---------- Descoberta, geração incremental, índice rápido e checagem ----------

function listarRecursivo(dir, regex) {
  if (!existsSync(dir)) return []
  const out = []
  const pilha = [dir]
  while (pilha.length > 0) {
    const atual = pilha.pop()
    for (const ent of readdirSync(atual, { withFileTypes: true })) {
      const cheio = join(atual, ent.name)
      if (ent.isDirectory()) pilha.push(cheio)
      else if (ent.isFile() && (!regex || regex.test(ent.name))) out.push(cheio)
    }
  }
  out.sort((a, b) => cmp(toPosix(a), toPosix(b)))
  return out
}

function descobrirAtivosCanonicos(publicDir) {
  const dirModelos = join(publicDir, 'modelos')
  const dirTexturas = join(publicDir, 'texturas')
  const modelos = listarRecursivo(dirModelos, EXT_MODELO_RE).map(abs => {
    const rel = toPosix(relative(dirModelos, abs))
    const chave = rel.replace(EXT_MODELO_RE, '')
    return {
      tipo: 'modelo',
      chave,
      absDesktop: abs,
      desktop: `modelos/${rel}`,
      mobileCandidato: `mobile/modelos/${rel}`,
      absMobile: join(publicDir, 'mobile/modelos', rel),
    }
  })
  const texturas = listarRecursivo(dirTexturas, EXT_TEXTURA_RE).map(abs => {
    const rel = toPosix(relative(dirTexturas, abs))
    return {
      tipo: 'textura',
      chave: rel,
      absDesktop: abs,
      desktop: `texturas/${rel}`,
      mobileCandidato: `mobile/texturas/${rel}`,
      absMobile: join(publicDir, 'mobile/texturas', rel),
    }
  })
  modelos.sort((a, b) => cmp(a.chave, b.chave))
  texturas.sort((a, b) => cmp(a.chave, b.chave))
  return [...modelos, ...texturas]
}

export function montarManifestoPerfis(ativos, limitePx = LIMITE_TEXTURA_MOBILE_PX) {
  const ordenados = [...ativos].sort((a, b) => cmp(a.tipo, b.tipo) || cmp(a.chave, b.chave))
  const modelosMobile = []
  const texturasMobile = []
  const compartilhados = []
  const exclusivosDesktop = []
  const exclusivosMobile = []
  const arquivosDesktop = []
  const arquivosMobile = []
  let totalBytesDesktop = 0
  let totalBytesMobile = 0

  for (const a of ordenados) {
    arquivosDesktop.push(a.desktop)
    arquivosMobile.push(a.mobile)
    totalBytesDesktop += a.bytesDesktop
    totalBytesMobile += a.bytesMobile
    if (a.temVarianteMobile) {
      if (a.tipo === 'modelo') modelosMobile.push(a.chave)
      else texturasMobile.push(a.chave)
      exclusivosDesktop.push(a.desktop)
      exclusivosMobile.push(a.mobile)
    } else {
      compartilhados.push(a.desktop)
    }
  }

  modelosMobile.sort(cmp)
  texturasMobile.sort(cmp)
  compartilhados.sort(cmp)
  exclusivosDesktop.sort(cmp)
  exclusivosMobile.sort(cmp)
  arquivosDesktop.sort(cmp)
  arquivosMobile.sort(cmp)

  return {
    versao: VERSAO_PIPELINE,
    limiteTexturaMobilePx: limitePx,
    variantesMobile: {
      modelos: modelosMobile,
      texturas: texturasMobile,
    },
    ativos: ordenados,
    perfis: {
      desktop: {
        arquivos: arquivosDesktop,
        totalBytes: totalBytesDesktop,
      },
      mobile: {
        arquivos: arquivosMobile,
        totalBytes: totalBytesMobile,
      },
    },
    particao: {
      compartilhados,
      exclusivosDesktop,
      exclusivosMobile,
    },
  }
}

function lerManifestoAnterior(manifestoPath, limitePx) {
  if (!existsSync(manifestoPath)) return new Map()
  try {
    const m = JSON.parse(readFileSync(manifestoPath, 'utf8'))
    if (m?.versao !== VERSAO_PIPELINE || m?.limiteTexturaMobilePx !== limitePx || !Array.isArray(m?.ativos)) {
      return new Map()
    }
    return new Map(m.ativos.map(a => [`${a.tipo}:${a.chave}`, a]))
  } catch {
    return new Map()
  }
}

function gravarManifestoSeMudou(manifestoPath, manifesto) {
  const texto = JSON.stringify(manifesto, null, 2) + '\n'
  if (existsSync(manifestoPath)) {
    try {
      if (readFileSync(manifestoPath, 'utf8') === texto) return false
    } catch { /* sobrescreve */ }
  }
  gravarAtomico(manifestoPath, texto)
  return true
}

function removerOrfaosMobile(mobileDir, esperadosRelativos) {
  if (!existsSync(mobileDir)) return 0
  let removidos = 0
  const existentes = listarRecursivo(mobileDir, null)
  for (const abs of existentes) {
    const rel = `mobile/${toPosix(relative(mobileDir, abs))}`
    if (!esperadosRelativos.has(rel)) {
      unlinkSync(abs)
      removidos++
    }
  }
  // Remove diretórios vazios remanescentes dentro de public/mobile/
  const limparVazios = dir => {
    if (!existsSync(dir)) return
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      if (ent.isDirectory()) limparVazios(join(dir, ent.name))
    }
    if (dir !== mobileDir && readdirSync(dir).length === 0) {
      rmSync(dir, { recursive: true, force: true })
    }
  }
  limparVazios(mobileDir)
  return removidos
}

async function executarEmLote(itens, concorrencia, fn) {
  const resultados = new Array(itens.length)
  let proximo = 0
  const workers = Array.from({ length: Math.min(concorrencia, itens.length) }, async () => {
    while (true) {
      const idx = proximo++
      if (idx >= itens.length) break
      resultados[idx] = await fn(itens[idx], idx)
    }
  })
  await Promise.all(workers)
  return resultados
}

/**
 * Scan rápido somente de cabeçalhos (sem recodificar binários nem calcular SHA-256).
 * Retorna `{ modelos, texturas }` com as chaves que possuem/exigem variante mobile.
 */
export function lerIndicePerfisAssets({ raiz = process.cwd(), limitePx = LIMITE_TEXTURA_MOBILE_PX } = {}) {
  const publicDir = join(resolve(raiz), 'public')
  const descobertos = descobrirAtivosCanonicos(publicDir)
  const modelos = []
  const texturas = []
  for (const item of descobertos) {
    if (item.tipo === 'modelo') {
      const { maxPx } = inspecionarCabecalhoGlbArquivo(item.absDesktop)
      if (maxPx > limitePx) modelos.push(item.chave)
    } else {
      const dim = lerDimensoesArquivoImagem(item.absDesktop)
      if (Math.max(dim.largura, dim.altura) > limitePx) texturas.push(item.chave)
    }
  }
  modelos.sort(cmp)
  texturas.sort(cmp)
  return { modelos, texturas }
}

/**
 * Modo `--indice`: escaneia apenas cabeçalhos (<200 ms) e grava/atualiza `public/perfis-assets.json`,
 * preservando hashes e tamanhos de variantes mobile já existentes quando nada mudou.
 */
export function gerarIndicePerfisAssets({ raiz = process.cwd(), limitePx = LIMITE_TEXTURA_MOBILE_PX } = {}) {
  const t0 = performance.now()
  const publicDir = join(resolve(raiz), 'public')
  const manifestoPath = join(publicDir, 'perfis-assets.json')
  const anteriores = lerManifestoAnterior(manifestoPath, limitePx)
  const descobertos = descobrirAtivosCanonicos(publicDir)

  const ativos = descobertos.map(item => {
    const bytesDesktop = statSync(item.absDesktop).size
    const anterior = anteriores.get(`${item.tipo}:${item.chave}`)
    const maxPxOriginal = item.tipo === 'modelo'
      ? inspecionarCabecalhoGlbArquivo(item.absDesktop).maxPx
      : (() => {
          const d = lerDimensoesArquivoImagem(item.absDesktop)
          return Math.max(d.largura, d.altura)
        })()
    const temVarianteMobile = maxPxOriginal > limitePx
    const desktopIgual = anterior && anterior.bytesDesktop === bytesDesktop && anterior.maxPxOriginal === maxPxOriginal

    if (!temVarianteMobile) {
      const sha = desktopIgual && !anterior.temVarianteMobile ? (anterior.sha256Desktop ?? '') : ''
      return {
        tipo: item.tipo,
        chave: item.chave,
        desktop: item.desktop,
        mobile: item.desktop,
        temVarianteMobile: false,
        maxPxOriginal,
        maxPxMobile: maxPxOriginal,
        bytesDesktop,
        bytesMobile: bytesDesktop,
        sha256Desktop: sha,
        sha256Mobile: sha,
      }
    }

    const existeMobile = existsSync(item.absMobile)
    const bytesMobileDisco = existeMobile ? statSync(item.absMobile).size : 0
    if (
      existeMobile &&
      desktopIgual &&
      anterior.temVarianteMobile &&
      anterior.bytesMobile === bytesMobileDisco &&
      anterior.maxPxMobile <= limitePx
    ) {
      return {
        tipo: item.tipo,
        chave: item.chave,
        desktop: item.desktop,
        mobile: item.mobileCandidato,
        temVarianteMobile: true,
        maxPxOriginal,
        maxPxMobile: anterior.maxPxMobile,
        bytesDesktop,
        bytesMobile: bytesMobileDisco,
        sha256Desktop: anterior.sha256Desktop ?? '',
        sha256Mobile: anterior.sha256Mobile ?? '',
      }
    }

    let maxPxMobile = Math.min(maxPxOriginal, limitePx)
    if (existeMobile) {
      maxPxMobile = item.tipo === 'modelo'
        ? inspecionarCabecalhoGlbArquivo(item.absMobile).maxPx
        : (() => {
            const d = lerDimensoesArquivoImagem(item.absMobile)
            return Math.max(d.largura, d.altura)
          })()
    }

    return {
      tipo: item.tipo,
      chave: item.chave,
      desktop: item.desktop,
      mobile: item.mobileCandidato,
      temVarianteMobile: true,
      maxPxOriginal,
      maxPxMobile,
      bytesDesktop,
      bytesMobile: bytesMobileDisco,
      sha256Desktop: desktopIgual ? (anterior.sha256Desktop ?? '') : '',
      sha256Mobile: '',
    }
  })

  const manifesto = montarManifestoPerfis(ativos, limitePx)
  gravarManifestoSeMudou(manifestoPath, manifesto)
  return {
    manifesto,
    duracaoMs: Math.round(performance.now() - t0),
  }
}

/**
 * Pipeline completo e incremental: gera variantes mobile ≤ `limitePx` em `public/mobile/`
 * e grava `public/perfis-assets.json`.
 */
export async function gerarAssetsMobile({
  raiz = process.cwd(),
  limitePx = LIMITE_TEXTURA_MOBILE_PX,
  concorrencia = Math.max(1, Math.min(6, cpus().length || 1)),
  encoder = null,
} = {}) {
  const t0 = performance.now()
  const publicDir = join(resolve(raiz), 'public')
  const mobileDir = join(publicDir, 'mobile')
  const manifestoPath = join(publicDir, 'perfis-assets.json')
  const anteriores = lerManifestoAnterior(manifestoPath, limitePx)
  const descobertos = descobrirAtivosCanonicos(publicDir)

  let encoderUsado = null
  let variantesGeradas = 0
  let variantesReaproveitadas = 0

  const ativos = await executarEmLote(descobertos, concorrencia, async item => {
    const desktopBuf = readFileSync(item.absDesktop)
    const bytesDesktop = desktopBuf.length
    const sha256Desktop = sha256Buffer(desktopBuf)
    const anterior = anteriores.get(`${item.tipo}:${item.chave}`)

    // Cache hit para ativos que não precisavam de variante e não mudaram
    if (
      anterior &&
      anterior.sha256Desktop === sha256Desktop &&
      anterior.temVarianteMobile === false &&
      anterior.maxPxOriginal <= limitePx &&
      !existsSync(item.absMobile)
    ) {
      return {
        tipo: item.tipo,
        chave: item.chave,
        desktop: item.desktop,
        mobile: item.desktop,
        temVarianteMobile: false,
        maxPxOriginal: anterior.maxPxOriginal,
        maxPxMobile: anterior.maxPxOriginal,
        bytesDesktop,
        bytesMobile: bytesDesktop,
        sha256Desktop,
        sha256Mobile: sha256Desktop,
      }
    }

    // Cache hit para ativos com variante mobile existente e íntegra
    if (
      anterior &&
      anterior.sha256Desktop === sha256Desktop &&
      anterior.temVarianteMobile === true &&
      anterior.sha256Mobile &&
      anterior.maxPxMobile <= limitePx &&
      existsSync(item.absMobile)
    ) {
      const mobileStat = statSync(item.absMobile)
      if (mobileStat.size === anterior.bytesMobile) {
        const mobileBufExistente = readFileSync(item.absMobile)
        if (sha256Buffer(mobileBufExistente) === anterior.sha256Mobile) {
          variantesReaproveitadas++
          return {
            tipo: item.tipo,
            chave: item.chave,
            desktop: item.desktop,
            mobile: item.mobileCandidato,
            temVarianteMobile: true,
            maxPxOriginal: anterior.maxPxOriginal,
            maxPxMobile: anterior.maxPxMobile,
            bytesDesktop,
            bytesMobile: mobileBufExistente.length,
            sha256Desktop,
            sha256Mobile: anterior.sha256Mobile,
          }
        }
      }
    }

    if (item.tipo === 'modelo') {
      const { maxPx, imagens } = inspecionarImagensGlbBuffer(desktopBuf)
      if (maxPx <= limitePx) {
        return {
          tipo: 'modelo',
          chave: item.chave,
          desktop: item.desktop,
          mobile: item.desktop,
          temVarianteMobile: false,
          maxPxOriginal: maxPx,
          maxPxMobile: maxPx,
          bytesDesktop,
          bytesMobile: bytesDesktop,
          sha256Desktop,
          sha256Mobile: sha256Desktop,
        }
      }

      if (!encoderUsado) encoderUsado = selecionarEncoder(encoder)
      const substituicoes = new Map()
      const processadosBv = new Set()
      let maxPxMobile = 0

      for (const im of imagens) {
        const alvo = calcularDimensoesAlvo(im.largura, im.altura, limitePx)
        if (!alvo.redimensionar) {
          maxPxMobile = Math.max(maxPxMobile, im.largura, im.altura)
          continue
        }
        if (processadosBv.has(im.bufferViewIndex)) {
          maxPxMobile = Math.max(maxPxMobile, alvo.largura, alvo.altura)
          continue
        }
        processadosBv.add(im.bufferViewIndex)
        const formato = mimeOuExtParaFormato(im.mimeType) ?? im.formato
        const novoImg = await redimensionarImagemBuffer(im.bytes, formato, alvo.largura, alvo.altura, { encoder: encoderUsado })
        const novaDim = lerDimensoesImagem(novoImg)
        if (!novaDim || Math.max(novaDim.largura, novaDim.altura) > limitePx) {
          throw new Error(`Imagem redimensionada excedeu ${limitePx} px em ${item.desktop} (bv ${im.bufferViewIndex})`)
        }
        maxPxMobile = Math.max(maxPxMobile, novaDim.largura, novaDim.altura)
        substituicoes.set(im.bufferViewIndex, novoImg)
      }

      const novoGlb = reempacotarGlbComImagens(desktopBuf, substituicoes)
      gravarAtomico(item.absMobile, novoGlb)
      variantesGeradas++

      return {
        tipo: 'modelo',
        chave: item.chave,
        desktop: item.desktop,
        mobile: item.mobileCandidato,
        temVarianteMobile: true,
        maxPxOriginal: maxPx,
        maxPxMobile,
        bytesDesktop,
        bytesMobile: novoGlb.length,
        sha256Desktop,
        sha256Mobile: sha256Buffer(novoGlb),
      }
    }

    // Textura solta em public/texturas/
    const dim = lerDimensoesImagem(desktopBuf)
    if (!dim) throw new Error(`Textura ilegível: ${item.desktop}`)
    const maxPx = Math.max(dim.largura, dim.altura)
    const alvo = calcularDimensoesAlvo(dim.largura, dim.altura, limitePx)

    if (!alvo.redimensionar) {
      return {
        tipo: 'textura',
        chave: item.chave,
        desktop: item.desktop,
        mobile: item.desktop,
        temVarianteMobile: false,
        maxPxOriginal: maxPx,
        maxPxMobile: maxPx,
        bytesDesktop,
        bytesMobile: bytesDesktop,
        sha256Desktop,
        sha256Mobile: sha256Desktop,
      }
    }

    if (!encoderUsado) encoderUsado = selecionarEncoder(encoder)
    const formato = mimeOuExtParaFormato(null, item.absDesktop) ?? dim.formato
    const novaTex = await redimensionarImagemBuffer(desktopBuf, formato, alvo.largura, alvo.altura, { encoder: encoderUsado })
    const novaDim = lerDimensoesImagem(novaTex)
    if (!novaDim || Math.max(novaDim.largura, novaDim.altura) > limitePx) {
      throw new Error(`Textura redimensionada excedeu ${limitePx} px em ${item.desktop}`)
    }
    gravarAtomico(item.absMobile, novaTex)
    variantesGeradas++

    return {
      tipo: 'textura',
      chave: item.chave,
      desktop: item.desktop,
      mobile: item.mobileCandidato,
      temVarianteMobile: true,
      maxPxOriginal: maxPx,
      maxPxMobile: Math.max(novaDim.largura, novaDim.altura),
      bytesDesktop,
      bytesMobile: novaTex.length,
      sha256Desktop,
      sha256Mobile: sha256Buffer(novaTex),
    }
  })

  const esperadosMobile = new Set(ativos.filter(a => a.temVarianteMobile).map(a => a.mobile))
  const variantesRemovidas = removerOrfaosMobile(mobileDir, esperadosMobile)

  const manifesto = montarManifestoPerfis(ativos, limitePx)
  gravarManifestoSeMudou(manifestoPath, manifesto)

  return {
    manifesto,
    estatisticas: {
      totalAtivos: ativos.length,
      variantesGeradas,
      variantesReaproveitadas,
      variantesRemovidas,
      encoder: encoderUsado,
      duracaoMs: Math.round(performance.now() - t0),
    },
  }
}

/**
 * Modo `--checar`: verifica o manifesto `public/perfis-assets.json`, consistência com os ativos
 * canônicos, teto `<= limitePx`, ausência de ampliação/duplicação e integridade das variantes existentes.
 */
export function checarAssetsMobile({ raiz = process.cwd(), limitePx = LIMITE_TEXTURA_MOBILE_PX } = {}) {
  const publicDir = join(resolve(raiz), 'public')
  const mobileDir = join(publicDir, 'mobile')
  const manifestoPath = join(publicDir, 'perfis-assets.json')
  const erros = []

  if (!existsSync(manifestoPath)) {
    return { ok: false, erros: ['Manifesto ausente: public/perfis-assets.json'], verificados: 0, variantesVerificadas: 0 }
  }

  let manifesto
  try {
    manifesto = JSON.parse(readFileSync(manifestoPath, 'utf8'))
  } catch (err) {
    return { ok: false, erros: [`Manifesto JSON inválido: ${err.message}`], verificados: 0, variantesVerificadas: 0 }
  }

  if (manifesto.versao !== VERSAO_PIPELINE) {
    erros.push(`Versão do manifesto divergente: ${manifesto.versao} (esperada ${VERSAO_PIPELINE})`)
  }
  if (manifesto.limiteTexturaMobilePx !== limitePx) {
    erros.push(`limiteTexturaMobilePx divergente: ${manifesto.limiteTexturaMobilePx} (esperado ${limitePx})`)
  }
  if (!Array.isArray(manifesto.ativos)) {
    erros.push('Campo "ativos" ausente ou inválido no manifesto')
    return { ok: false, erros, verificados: 0, variantesVerificadas: 0 }
  }

  const descobertos = descobrirAtivosCanonicos(publicDir)
  const porChaveDisco = new Map(descobertos.map(d => [`${d.tipo}:${d.chave}`, d]))
  const porChaveManifesto = new Map()
  let variantesVerificadas = 0

  for (const a of manifesto.ativos) {
    const id = `${a.tipo}:${a.chave}`
    if (porChaveManifesto.has(id)) erros.push(`Ativo duplicado no manifesto: ${id}`)
    porChaveManifesto.set(id, a)

    const disco = porChaveDisco.get(id)
    if (!disco) {
      erros.push(`Ativo listado no manifesto não existe no disco: ${a.desktop}`)
      continue
    }

    const bytesDesktopReal = statSync(disco.absDesktop).size
    if (a.bytesDesktop !== bytesDesktopReal) {
      erros.push(`bytesDesktop divergente em ${a.desktop}: manifesto=${a.bytesDesktop}, disco=${bytesDesktopReal}`)
    }
    if (a.sha256Desktop) {
      const shaReal = sha256Arquivo(disco.absDesktop)
      if (a.sha256Desktop !== shaReal) erros.push(`sha256Desktop divergente em ${a.desktop}`)
    }

    const maxPxOrigReal = a.tipo === 'modelo'
      ? inspecionarCabecalhoGlbArquivo(disco.absDesktop).maxPx
      : (() => {
          const d = lerDimensoesArquivoImagem(disco.absDesktop)
          return Math.max(d.largura, d.altura)
        })()

    if (a.maxPxOriginal !== maxPxOrigReal) {
      erros.push(`maxPxOriginal divergente em ${a.desktop}: manifesto=${a.maxPxOriginal}, real=${maxPxOrigReal}`)
    }

    const deveriaTerVariante = maxPxOrigReal > limitePx
    if (a.temVarianteMobile !== deveriaTerVariante) {
      erros.push(`temVarianteMobile divergente em ${a.desktop}: manifesto=${a.temVarianteMobile}, esperado=${deveriaTerVariante}`)
    }

    if (!deveriaTerVariante) {
      if (a.mobile !== a.desktop) erros.push(`Ativo ≤ ${limitePx} px deveria apontar para o canônico: ${a.desktop}`)
      if (a.maxPxMobile > a.maxPxOriginal) erros.push(`Ativo ampliado indevidamente: ${a.desktop}`)
      if (existsSync(disco.absMobile)) erros.push(`Ativo ≤ ${limitePx} px duplicado em mobile/: ${disco.mobileCandidato}`)
      continue
    }

    if (a.mobile !== disco.mobileCandidato) {
      erros.push(`Caminho mobile divergente em ${a.desktop}: ${a.mobile} (esperado ${disco.mobileCandidato})`)
    }
    if (a.maxPxMobile > limitePx) {
      erros.push(`maxPxMobile acima do limite em ${a.mobile}: ${a.maxPxMobile} > ${limitePx}`)
    }

    const existeMobile = existsSync(disco.absMobile)
    if (!existeMobile) {
      if (a.bytesMobile > 0 || a.sha256Mobile) {
        erros.push(`Variante mobile esperada ausente no disco: ${a.mobile}`)
      }
      continue
    }

    variantesVerificadas++
    const mobileBuf = readFileSync(disco.absMobile)
    if (a.bytesMobile > 0 && a.bytesMobile !== mobileBuf.length) {
      erros.push(`bytesMobile divergente em ${a.mobile}: manifesto=${a.bytesMobile}, disco=${mobileBuf.length}`)
    }
    if (a.sha256Mobile && sha256Buffer(mobileBuf) !== a.sha256Mobile) {
      erros.push(`sha256Mobile divergente em ${a.mobile}`)
    }

    if (a.tipo === 'modelo') {
      try {
        const { maxPx } = inspecionarImagensGlbBuffer(mobileBuf)
        if (maxPx > limitePx) erros.push(`GLB mobile excede ${limitePx} px: ${a.mobile} (${maxPx} px)`)
        if (maxPx !== a.maxPxMobile) erros.push(`maxPxMobile divergente em ${a.mobile}: manifesto=${a.maxPxMobile}, real=${maxPx}`)
        verificarPreservacaoNaoImagemGlb(readFileSync(disco.absDesktop), mobileBuf)
      } catch (err) {
        erros.push(`Integridade GLB falhou em ${a.mobile}: ${err.message}`)
      }
    } else {
      const dim = lerDimensoesImagem(mobileBuf)
      const maxPx = dim ? Math.max(dim.largura, dim.altura) : 0
      if (!dim) erros.push(`Textura mobile ilegível: ${a.mobile}`)
      else if (maxPx > limitePx) erros.push(`Textura mobile excede ${limitePx} px: ${a.mobile} (${maxPx} px)`)
      else if (maxPx !== a.maxPxMobile) erros.push(`maxPxMobile divergente em ${a.mobile}: manifesto=${a.maxPxMobile}, real=${maxPx}`)
    }
  }

  for (const d of descobertos) {
    if (!porChaveManifesto.has(`${d.tipo}:${d.chave}`)) {
      erros.push(`Ativo no disco ausente do manifesto: ${d.desktop}`)
    }
  }

  // Confere se há órfãos em public/mobile/
  const esperadosMobile = new Set(manifesto.ativos.filter(a => a.temVarianteMobile).map(a => a.mobile))
  for (const abs of listarRecursivo(mobileDir, null)) {
    const rel = `mobile/${toPosix(relative(mobileDir, abs))}`
    if (!esperadosMobile.has(rel)) erros.push(`Arquivo órfão em public/mobile/: ${rel}`)
  }

  // Confere se variantesMobile, perfis e particao batem exatamente com o reconstruído de `ativos`
  const esperado = montarManifestoPerfis(manifesto.ativos, limitePx)
  for (const secao of ['variantesMobile', 'perfis', 'particao']) {
    if (JSON.stringify(manifesto[secao]) !== JSON.stringify(esperado[secao])) {
      erros.push(`Seção "${secao}" inconsistente com a lista de ativos`)
    }
  }

  return {
    ok: erros.length === 0,
    erros,
    verificados: descobertos.length,
    variantesVerificadas,
  }
}

function formatarMB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

// ---------- Entrada CLI ----------

const ehPrincipal = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))
if (ehPrincipal) {
  const args = process.argv.slice(2)
  const valorOpt = flag => {
    const i = args.indexOf(flag)
    return i >= 0 ? args[i + 1] : undefined
  }
  const raiz = valorOpt('--raiz') ?? process.cwd()
  const limiteStr = valorOpt('--limite')
  const limitePx = limiteStr ? Number(limiteStr) : LIMITE_TEXTURA_MOBILE_PX
  const encoder = valorOpt('--encoder') ?? null
  const concStr = valorOpt('--concorrencia')
  const concorrencia = concStr ? Number(concStr) : undefined
  const modoIndice = args.includes('--indice')
  const modoChecar = args.includes('--checar')
  const modoJson = args.includes('--json')

  if (modoChecar) {
    const r = checarAssetsMobile({ raiz, limitePx })
    if (modoJson) {
      console.log(JSON.stringify(r, null, 2))
    } else if (r.ok) {
      console.log(`assets mobile OK: ${r.verificados} ativos verificados (${r.variantesVerificadas} variantes em disco, teto ≤ ${limitePx} px)`)
    } else {
      console.error(`assets mobile FALHOU (${r.erros.length} erro(s)):`)
      for (const e of r.erros) console.error(`  - ${e}`)
    }
    process.exitCode = r.ok ? 0 : 1
  } else if (modoIndice) {
    const { manifesto, duracaoMs } = gerarIndicePerfisAssets({ raiz, limitePx })
    if (modoJson) {
      console.log(JSON.stringify(manifesto, null, 2))
    } else {
      console.log(
        `índice de perfis: ${manifesto.ativos.length} ativos ` +
        `(${manifesto.variantesMobile.modelos.length} modelos + ${manifesto.variantesMobile.texturas.length} texturas mobile, ${duracaoMs} ms) → public/perfis-assets.json`,
      )
    }
  } else {
    const { manifesto, estatisticas } = await gerarAssetsMobile({ raiz, limitePx, encoder, concorrencia })
    if (modoJson) {
      console.log(JSON.stringify(manifesto, null, 2))
    } else {
      const dBytes = manifesto.perfis.desktop.totalBytes
      const mBytes = manifesto.perfis.mobile.totalBytes
      const econPct = dBytes > 0 ? (((dBytes - mBytes) / dBytes) * 100).toFixed(1) : '0.0'
      console.log(
        `assets mobile: ${estatisticas.totalAtivos} ativos ` +
        `(${estatisticas.variantesGeradas} geradas, ${estatisticas.variantesReaproveitadas} em cache, ${estatisticas.variantesRemovidas} removidas` +
        `${estatisticas.encoder ? `, encoder=${estatisticas.encoder}` : ''}, ${estatisticas.duracaoMs} ms) · ` +
        `desktop ${formatarMB(dBytes)} → mobile ${formatarMB(mBytes)} (-${econPct}%)`,
      )
    }
  }
}
