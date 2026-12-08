import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { crc32, deflateSync, inflateSync } from 'node:zlib'
import {
  ARQUIVOS_SWIFT_COMPARTILHADOS,
  ICONE_SLOTS,
  executarGeracao,
  gerarProjetoCompleto,
} from './gerar-xcodeproj.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const APPLE_DIR = join(REPO_ROOT, 'apple')
const PBXPROJ_PATH = join(APPLE_DIR, 'JogoIdiomas.xcodeproj/project.pbxproj')
const GERADOR_PATH = join(REPO_ROOT, 'scripts/gerar-xcodeproj.mjs')

const UUID_RE = /^[0-9A-F]{24}$/

type PbxValue = string | PbxValue[] | { [key: string]: PbxValue }

/**
 * Parser completo do formato NeXTSTEP/OpenStep ASCII plist usado pelo `project.pbxproj`.
 * Falha com erro explícito em qualquer sintaxe inválida, chave duplicada ou token inesperado.
 */
function parsearPbxproj(texto: string): { raiz: Record<string, PbxValue>; chavesDuplicadas: string[] } {
  let pos = 0
  const len = texto.length
  const chavesDuplicadas: string[] = []

  function pularEspacosEComentarios() {
    while (pos < len) {
      const ch = texto[pos]
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
        pos++
        continue
      }
      if (ch === '/' && texto[pos + 1] === '/') {
        pos += 2
        while (pos < len && texto[pos] !== '\n') pos++
        continue
      }
      if (ch === '/' && texto[pos + 1] === '*') {
        pos += 2
        const fim = texto.indexOf('*/', pos)
        if (fim === -1) throw new Error(`Comentário /* não fechado na posição ${pos}`)
        pos = fim + 2
        continue
      }
      break
    }
  }

  function lerString(): string {
    pularEspacosEComentarios()
    if (texto[pos] === '"') {
      pos++
      let out = ''
      while (pos < len) {
        const ch = texto[pos++]
        if (ch === '"') return out
        if (ch === '\\') {
          if (pos >= len) throw new Error('Escape incompleto em string')
          const esc = texto[pos++]
          if (esc === 'n') out += '\n'
          else if (esc === 'r') out += '\r'
          else if (esc === 't') out += '\t'
          else out += esc
        } else {
          out += ch
        }
      }
      throw new Error('String entre aspas não fechada')
    }

    const inicio = pos
    while (pos < len && /[A-Za-z0-9_./$+-]/.test(texto[pos])) {
      pos++
    }
    if (pos === inicio) {
      throw new Error(`Token inesperado na posição ${pos}: "${texto.slice(pos, pos + 20)}"`)
    }
    return texto.slice(inicio, pos)
  }

  function lerValor(): PbxValue {
    pularEspacosEComentarios()
    const ch = texto[pos]
    if (ch === '{') return lerDict()
    if (ch === '(') return lerArray()
    return lerString()
  }

  function lerArray(): PbxValue[] {
    pos++ // '('
    const itens: PbxValue[] = []
    while (true) {
      pularEspacosEComentarios()
      if (texto[pos] === ')') {
        pos++
        return itens
      }
      itens.push(lerValor())
      pularEspacosEComentarios()
      if (texto[pos] === ',') {
        pos++
      } else if (texto[pos] !== ')') {
        throw new Error(`Esperado "," ou ")" na posição ${pos}`)
      }
    }
  }

  function lerDict(): Record<string, PbxValue> {
    pos++ // '{'
    const obj: Record<string, PbxValue> = {}
    while (true) {
      pularEspacosEComentarios()
      if (texto[pos] === '}') {
        pos++
        return obj
      }
      const chave = lerString()
      pularEspacosEComentarios()
      if (texto[pos] !== '=') {
        throw new Error(`Esperado "=" após chave "${chave}" na posição ${pos}`)
      }
      pos++
      const valor = lerValor()
      pularEspacosEComentarios()
      if (texto[pos] !== ';') {
        throw new Error(`Esperado ";" após valor de "${chave}" na posição ${pos}`)
      }
      pos++
      if (Object.prototype.hasOwnProperty.call(obj, chave)) {
        chavesDuplicadas.push(chave)
      }
      obj[chave] = valor
    }
  }

  pularEspacosEComentarios()
  const raiz = lerDict()
  pularEspacosEComentarios()
  if (pos !== len) {
    throw new Error(`Conteúdo excedente após raiz do pbxproj na posição ${pos}`)
  }
  return { raiz, chavesDuplicadas }
}

type PlistValue = string | boolean | number | PlistValue[] | { [key: string]: PlistValue }

/**
 * Parser estrutural de XML Property List (Apple plist 1.0) para validar Info.plist e .entitlements.
 */
function parsearXmlPlist(xml: string): Record<string, PlistValue> {
  expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true)
  expect(xml).toContain('<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"')
  expect(xml).toContain('<plist version="1.0">')
  expect(xml).toContain('</plist>')

  const corpoMatch = xml.match(/<plist version="1\.0">\s*([\s\S]*?)\s*<\/plist>/)
  expect(corpoMatch).not.toBeNull()
  const corpo = corpoMatch![1].trim()

  let pos = 0
  const len = corpo.length

  function pularEspacos() {
    while (pos < len && /\s/.test(corpo[pos])) pos++
  }

  function decodificarEntidades(s: string): string {
    return s
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, '&')
  }

  function lerTagFechamento(nome: string) {
    pularEspacos()
    const esperado = `</${nome}>`
    if (!corpo.startsWith(esperado, pos)) {
      throw new Error(`Tag de fechamento esperada ${esperado} em: ${corpo.slice(pos, pos + 40)}`)
    }
    pos += esperado.length
  }

  function lerConteudoSimples(nome: string): string {
    const inicio = `<${nome}>`
    if (!corpo.startsWith(inicio, pos)) {
      throw new Error(`Tag esperada ${inicio} em: ${corpo.slice(pos, pos + 40)}`)
    }
    pos += inicio.length
    const fim = corpo.indexOf(`</${nome}>`, pos)
    if (fim === -1) throw new Error(`Tag <${nome}> sem fechamento`)
    const conteudo = corpo.slice(pos, fim)
    pos = fim + nome.length + 3
    return decodificarEntidades(conteudo)
  }

  function lerValor(): PlistValue {
    pularEspacos()
    if (corpo.startsWith('<true/>', pos)) {
      pos += 7
      return true
    }
    if (corpo.startsWith('<false/>', pos)) {
      pos += 8
      return false
    }
    if (corpo.startsWith('<dict/>', pos)) {
      pos += 7
      return {}
    }
    if (corpo.startsWith('<array/>', pos)) {
      pos += 8
      return []
    }
    if (corpo.startsWith('<string>', pos)) {
      return lerConteudoSimples('string')
    }
    if (corpo.startsWith('<integer>', pos)) {
      return Number(lerConteudoSimples('integer'))
    }
    if (corpo.startsWith('<array>', pos)) {
      pos += 7
      const itens: PlistValue[] = []
      while (true) {
        pularEspacos()
        if (corpo.startsWith('</array>', pos)) {
          pos += 8
          return itens
        }
        itens.push(lerValor())
      }
    }
    if (corpo.startsWith('<dict>', pos)) {
      pos += 6
      const dict: Record<string, PlistValue> = {}
      while (true) {
        pularEspacos()
        if (corpo.startsWith('</dict>', pos)) {
          pos += 7
          return dict
        }
        const chave = lerConteudoSimples('key')
        dict[chave] = lerValor()
      }
    }
    throw new Error(`Elemento plist inesperado em: ${corpo.slice(pos, pos + 40)}`)
  }

  const raiz = lerValor()
  pularEspacos()
  if (pos !== len) {
    throw new Error(`Conteúdo excedente no XML plist: ${corpo.slice(pos, pos + 40)}`)
  }
  if (typeof raiz !== 'object' || raiz === null || Array.isArray(raiz)) {
    throw new Error('Raiz do plist deve ser <dict>')
  }
  return raiz
}

/**
 * Remove strings e comentários de código Swift para checar balanço de delimitadores.
 */
function removerComentariosEStringsSwift(codigo: string): string {
  let out = ''
  let i = 0
  const n = codigo.length
  while (i < n) {
    // Comentário de linha
    if (codigo[i] === '/' && codigo[i + 1] === '/') {
      while (i < n && codigo[i] !== '\n') i++
      continue
    }
    // Comentário de bloco (suporta aninhamento em Swift)
    if (codigo[i] === '/' && codigo[i + 1] === '*') {
      let depth = 1
      i += 2
      while (i < n && depth > 0) {
        if (codigo[i] === '/' && codigo[i + 1] === '*') { depth++; i += 2 }
        else if (codigo[i] === '*' && codigo[i + 1] === '/') { depth--; i += 2 }
        else i++
      }
      continue
    }
    // Multiline string literal """..."""
    if (codigo.startsWith('"""', i)) {
      i += 3
      while (i < n && !codigo.startsWith('"""', i)) {
        if (codigo[i] === '\\') i += 2
        else i++
      }
      i += 3
      continue
    }
    // String literal "..."
    if (codigo[i] === '"') {
      i++
      while (i < n && codigo[i] !== '"') {
        if (codigo[i] === '\\') i += 2
        else i++
      }
      i++
      continue
    }
    out += codigo[i++]
  }
  return out
}

function coletarReferenciasUuid(valor: PbxValue, destino: Set<string>, chavePai = '') {
  if (typeof valor === 'string') {
    if (UUID_RE.test(valor)) destino.add(valor)
    return
  }
  if (Array.isArray(valor)) {
    for (const item of valor) coletarReferenciasUuid(item, destino, chavePai)
    return
  }
  for (const [k, v] of Object.entries(valor)) {
    if (UUID_RE.test(k)) destino.add(k)
    coletarReferenciasUuid(v, destino, k)
  }
}

/**
 * O PNG do gerador (assinatura, IHDR, um IDAT, IEND) com os mesmos pixels em outra compressão,
 * como sai de um Node com outro zlib. `mudar` altera os pixels crus antes de recomprimir.
 */
function recomprimirIcone(png: Buffer, mudar: (pixels: Buffer) => void = () => {}): Buffer {
  const pixels = inflateSync(png.subarray(41, png.length - 16))
  mudar(pixels)
  const idat = Buffer.concat([Buffer.from('IDAT'), deflateSync(pixels, { level: 0 })])
  const tamanho = Buffer.alloc(4)
  tamanho.writeUInt32BE(idat.length - 4)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(idat))
  return Buffer.concat([png.subarray(0, 33), tamanho, idat, crc, png.subarray(-12)])
}

describe('Projeto Xcode reproduzível (apple/JogoIdiomas.xcodeproj)', () => {
  it('é gerado deterministicamente e está 100% sincronizado com scripts/gerar-xcodeproj.mjs', () => {
    const primeira = gerarProjetoCompleto()
    const segunda = gerarProjetoCompleto()

    expect([...primeira.arquivos.keys()]).toEqual([...segunda.arquivos.keys()])
    for (const [rel, conteudo] of primeira.arquivos) {
      const a = Buffer.isBuffer(conteudo) ? conteudo : Buffer.from(conteudo, 'utf8')
      const outro = segunda.arquivos.get(rel)!
      const b = Buffer.isBuffer(outro) ? outro : Buffer.from(outro, 'utf8')
      expect(a.equals(b), `arquivo ${rel} deve ser determinístico`).toBe(true)
    }

    const verificacao = executarGeracao({ apenasChecar: true })
    expect(verificacao.alterados).toEqual([])
    expect(verificacao.total).toBeGreaterThanOrEqual(15)

    const cli = spawnSync(process.execPath, [GERADOR_PATH, '--checar'], { encoding: 'utf8' })
    expect(cli.status, cli.stderr || cli.stdout).toBe(0)
  })

  it('compara ícone pelo conteúdo: outra compressão dos mesmos pixels está em dia, pixel trocado não', () => {
    const dir = mkdtempSync(join(tmpdir(), 'apple-icones-'))
    try {
      executarGeracao({ baseDir: dir })
      const rel = `Assets.xcassets/AppIcon.appiconset/${ICONE_SLOTS[1].filename}`
      const original = readFileSync(join(dir, rel))

      const recomprimido = recomprimirIcone(original)
      expect(recomprimido.equals(original)).toBe(false)
      writeFileSync(join(dir, rel), recomprimido)
      expect(executarGeracao({ baseDir: dir, apenasChecar: true }).alterados).toEqual([])
      expect(executarGeracao({ baseDir: dir }).alterados).toEqual([])
      expect(readFileSync(join(dir, rel)).equals(recomprimido)).toBe(true)

      writeFileSync(join(dir, rel), recomprimirIcone(original, (pixels) => { pixels[1] ^= 0xff }))
      expect(executarGeracao({ baseDir: dir, apenasChecar: true }).alterados).toEqual([rel])

      const invalidos = {
        truncado: original.subarray(0, 60),
        'CRC do IHDR trocado': Buffer.from(original).fill(original[29] ^ 0xff, 29, 30),
        'lixo depois do IEND': Buffer.concat([original, Buffer.from('lixo')]),
      }
      for (const [caso, bytes] of Object.entries(invalidos)) {
        writeFileSync(join(dir, rel), bytes)
        expect(executarGeracao({ baseDir: dir, apenasChecar: true }).alterados, caso).toEqual([rel])
      }
      expect(executarGeracao({ baseDir: dir }).alterados).toEqual([rel])
      expect(readFileSync(join(dir, rel)).equals(original)).toBe(true)
    } finally { rmSync(dir, { recursive: true, force: true }) }
  })

  it('tem project.pbxproj estruturalmente íntegro, sem referências quebradas nem objetos órfãos', () => {
    const raw = readFileSync(PBXPROJ_PATH, 'utf8')
    expect(raw.startsWith('// !$*UTF8*$!\n')).toBe(true)

    const { raiz, chavesDuplicadas } = parsearPbxproj(raw)
    expect(chavesDuplicadas).toEqual([])
    expect(raiz.archiveVersion).toBe('1')
    expect(raiz.objectVersion).toBe('56')

    const objects = raiz.objects as Record<string, Record<string, PbxValue>>
    const todosIds = new Set(Object.keys(objects))
    expect(todosIds.size).toBeGreaterThan(20)

    for (const uuid of todosIds) {
      expect(uuid).toMatch(UUID_RE)
      expect(typeof objects[uuid].isa).toBe('string')
    }

    // Todo UUID referenciado em qualquer campo deve existir na tabela `objects`.
    const rootObject = raiz.rootObject as string
    expect(todosIds.has(rootObject)).toBe(true)
    expect(objects[rootObject].isa).toBe('PBXProject')

    for (const [ownerId, obj] of Object.entries(objects)) {
      const refs = new Set<string>()
      coletarReferenciasUuid(obj, refs)
      for (const ref of refs) {
        expect(todosIds.has(ref), `UUID ${ref} referenciado em ${ownerId} deve existir em objects`).toBe(true)
      }
    }

    // BFS a partir de rootObject: nenhum objeto órfão permitido.
    const alcancaveis = new Set<string>([rootObject])
    const fila = [rootObject]
    while (fila.length > 0) {
      const atual = fila.shift()!
      const refs = new Set<string>()
      coletarReferenciasUuid(objects[atual], refs)
      for (const ref of refs) {
        if (!alcancaveis.has(ref)) {
          alcancaveis.add(ref)
          fila.push(ref)
        }
      }
    }

    const orfaos = [...todosIds].filter((id) => !alcancaveis.has(id))
    expect(orfaos).toEqual([])
  })

  it('referencia apenas arquivos reais em disco e configura corretamente JogoIdiomasMac e JogoIdiomasIOS', () => {
    const { raiz } = parsearPbxproj(readFileSync(PBXPROJ_PATH, 'utf8'))
    const objects = raiz.objects as Record<string, Record<string, PbxValue>>
    const project = objects[raiz.rootObject as string]

    // Caminhar na árvore de PBXGroup a partir do mainGroup para conferir existência em disco.
    const arquivosVerificados: string[] = []
    function visitarGrupo(groupId: string, dirAtual: string) {
      const grupo = objects[groupId]
      expect(grupo.isa).toBe('PBXGroup')
      const proximoDir = typeof grupo.path === 'string' ? join(dirAtual, grupo.path) : dirAtual
      const filhos = (grupo.children as string[]) ?? []
      for (const filhoId of filhos) {
        const filho = objects[filhoId]
        if (filho.isa === 'PBXGroup') {
          visitarGrupo(filhoId, proximoDir)
        } else if (filho.isa === 'PBXFileReference') {
          if (filho.sourceTree === 'BUILT_PRODUCTS_DIR') continue
          const caminho = join(proximoDir, filho.path as string)
          expect(existsSync(caminho), `arquivo referenciado ausente em disco: ${relative(REPO_ROOT, caminho)}`).toBe(true)
          arquivosVerificados.push(relative(APPLE_DIR, caminho))
        }
      }
    }
    visitarGrupo(project.mainGroup as string, APPLE_DIR)

    for (const swift of ARQUIVOS_SWIFT_COMPARTILHADOS) {
      expect(arquivosVerificados).toContain(`Shared/${swift}`)
    }
    expect(arquivosVerificados).toContain('macOS/Info.plist')
    expect(arquivosVerificados).toContain('macOS/JogoIdiomasMac.entitlements')
    expect(arquivosVerificados).toContain('iOS/Info.plist')
    expect(arquivosVerificados).toContain('iOS/JogoIdiomasIOS.entitlements')
    expect(arquivosVerificados).toContain('Base.xcconfig')
    expect(arquivosVerificados).toContain('Local.xcconfig.example')
    expect(arquivosVerificados).toContain('Assets.xcassets')

    // Verificar configurações do projeto (Base.xcconfig, script sandboxing, sem team fixo)
    const projConfigList = objects[project.buildConfigurationList as string]
    for (const cfgId of projConfigList.buildConfigurations as string[]) {
      const cfg = objects[cfgId]
      const baseRef = objects[cfg.baseConfigurationReference as string]
      expect(baseRef?.path).toBe('Base.xcconfig')
      const bs = cfg.buildSettings as Record<string, PbxValue>
      expect(bs.CODE_SIGN_STYLE).toBe('Automatic')
      expect(bs.ENABLE_USER_SCRIPT_SANDBOXING).toBe('NO')
      expect(bs.DEVELOPMENT_TEAM).toBeUndefined()
    }

    // Verificar os dois targets nativos
    const targetIds = project.targets as string[]
    expect(targetIds).toHaveLength(2)

    const targetsPorNome = new Map<string, { id: string; obj: Record<string, PbxValue> }>()
    for (const tid of targetIds) {
      const t = objects[tid]
      expect(t.isa).toBe('PBXNativeTarget')
      expect(t.productType).toBe('com.apple.product-type.application')
      targetsPorNome.set(t.name as string, { id: tid, obj: t })
    }

    expect(targetsPorNome.has('JogoIdiomasMac')).toBe(true)
    expect(targetsPorNome.has('JogoIdiomasIOS')).toBe(true)

    // Conferir configurações de JogoIdiomasMac
    const macTarget = targetsPorNome.get('JogoIdiomasMac')!
    const macConfigs = (objects[macTarget.obj.buildConfigurationList as string].buildConfigurations as string[]).map(
      (cid) => objects[cid].buildSettings as Record<string, PbxValue>
    )
    for (const bs of macConfigs) {
      expect(bs.SDKROOT).toBe('macosx')
      expect(bs.MACOSX_DEPLOYMENT_TARGET).toBe('13.0')
      expect(bs.CODE_SIGN_STYLE).toBe('Automatic')
      expect(bs.INFOPLIST_FILE).toBe('macOS/Info.plist')
      expect(bs.CODE_SIGN_ENTITLEMENTS).toBe('macOS/JogoIdiomasMac.entitlements')
      expect(bs.PRODUCT_BUNDLE_IDENTIFIER).toBe('$(BUNDLE_ID_PREFIX).macos')
      expect(bs.DEVELOPMENT_TEAM).toBeUndefined()
    }

    // Conferir configurações de JogoIdiomasIOS
    const iosTarget = targetsPorNome.get('JogoIdiomasIOS')!
    const iosConfigs = (objects[iosTarget.obj.buildConfigurationList as string].buildConfigurations as string[]).map(
      (cid) => objects[cid].buildSettings as Record<string, PbxValue>
    )
    for (const bs of iosConfigs) {
      expect(bs.SDKROOT).toBe('iphoneos')
      expect(bs.IPHONEOS_DEPLOYMENT_TARGET).toBe('16.0')
      expect(bs.TARGETED_DEVICE_FAMILY).toBe('1')
      expect(bs.CODE_SIGN_STYLE).toBe('Automatic')
      expect(bs.INFOPLIST_FILE).toBe('iOS/Info.plist')
      expect(bs.CODE_SIGN_ENTITLEMENTS).toBe('iOS/JogoIdiomasIOS.entitlements')
      expect(bs.PRODUCT_BUNDLE_IDENTIFIER).toBe('$(BUNDLE_ID_PREFIX).ios')
      expect(bs.DEVELOPMENT_TEAM).toBeUndefined()
    }

    // Conferir fases de cópia do WebBundle nos dois targets
    for (const [nome, pasta] of [
      ['JogoIdiomasMac', 'macos'],
      ['JogoIdiomasIOS', 'ios'],
    ] as const) {
      const target = targetsPorNome.get(nome)!
      const phases = (target.obj.buildPhases as string[]).map((pid) => objects[pid])
      const sourcesPhase = phases.find((p) => p.isa === 'PBXSourcesBuildPhase')!
      expect((sourcesPhase.files as string[]).map(id => objects[objects[id].fileRef as string].path).sort())
        .toEqual([...ARQUIVOS_SWIFT_COMPARTILHADOS].sort())
      expect(objects[target.obj.productReference as string].path).toBe(nome + '.app')

      const resourcesPhase = phases.find((p) => p.isa === 'PBXResourcesBuildPhase')!
      expect((resourcesPhase.files as string[]).map(id => objects[objects[id].fileRef as string].path)).toEqual(['Assets.xcassets'])

      const scriptPhase = phases.find((p) => p.isa === 'PBXShellScriptBuildPhase')!
      expect(scriptPhase).toBeDefined()
      const script = scriptPhase.shellScript as string
      expect(script).toContain(`WebBundles/${pasta}`)
      expect(script).toContain('/WebBundle')
      expect(script).toContain('npm run apple:pacote')
      expect(script).toContain('error:')
    }

    // Conferir shared schemes sincronizados com os UUIDs reais dos targets
    for (const nome of ['JogoIdiomasMac', 'JogoIdiomasIOS']) {
      const schemePath = join(APPLE_DIR, `JogoIdiomas.xcodeproj/xcshareddata/xcschemes/${nome}.xcscheme`)
      expect(existsSync(schemePath)).toBe(true)
      const xml = readFileSync(schemePath, 'utf8')
      const targetId = targetsPorNome.get(nome)!.id
      expect(xml).toContain(`BlueprintIdentifier = "${targetId}"`)
      expect(xml).toContain(`BuildableName = "${nome}.app"`)
      expect(xml).toContain(`BlueprintName = "${nome}"`)
      expect(xml).toContain('ReferencedContainer = "container:JogoIdiomas.xcodeproj"')
    }

    // Zero dependências de terceiros (sem SPM remoto, sem CocoaPods, sem Electron/Capacitor/Tauri)
    const isas = new Set(Object.values(objects).map((o) => o.isa as string))
    expect(isas.has('XCRemoteSwiftPackageReference')).toBe(false)
    expect(isas.has('XCSwiftPackageProductDependency')).toBe(false)
    expect(existsSync(join(APPLE_DIR, 'Podfile'))).toBe(false)
    expect(existsSync(join(APPLE_DIR, 'Package.swift'))).toBe(false)
  })
})

describe('Configurações XML (Info.plist, Entitlements, xcconfig e Assets.xcassets)', () => {
  it('valida Info.plist de macOS e iOS sem NSAllowsArbitraryLoads', () => {
    const macRaw = readFileSync(join(APPLE_DIR, 'macOS/Info.plist'), 'utf8')
    const mac = parsearXmlPlist(macRaw)
    expect(mac.CFBundleIdentifier).toBe('$(PRODUCT_BUNDLE_IDENTIFIER)')
    expect(mac.JOGO_PLATFORM).toBe('macos')
    expect(mac.JOGO_PROFILE).toBe('desktop')
    expect(String(mac.JOGO_CLOUD_API_BASE)).toMatch(/^https:\/\//)
    expect(mac.JOGO_ACCESS_CLIENT_ID).toBe('$(JOGO_ACCESS_CLIENT_ID)')
    expect(mac.JOGO_ACCESS_CLIENT_SECRET).toBe('$(JOGO_ACCESS_CLIENT_SECRET)')
    expect(String(mac.NSMicrophoneUsageDescription).length).toBeGreaterThan(10)
    expect(String(mac.NSSpeechRecognitionUsageDescription).length).toBeGreaterThan(10)
    expect(macRaw).not.toContain('NSAllowsArbitraryLoads')

    const iosRaw = readFileSync(join(APPLE_DIR, 'iOS/Info.plist'), 'utf8')
    const ios = parsearXmlPlist(iosRaw)
    expect(ios.CFBundleIdentifier).toBe('$(PRODUCT_BUNDLE_IDENTIFIER)')
    expect(ios.LSRequiresIPhoneOS).toBe(true)
    expect(ios.JOGO_PLATFORM).toBe('ios')
    expect(ios.JOGO_PROFILE).toBe('leve')
    expect(String(ios.JOGO_CLOUD_API_BASE)).toMatch(/^https:\/\//)
    expect(ios.JOGO_ACCESS_CLIENT_ID).toBe('$(JOGO_ACCESS_CLIENT_ID)')
    expect(ios.JOGO_ACCESS_CLIENT_SECRET).toBe('$(JOGO_ACCESS_CLIENT_SECRET)')
    expect(String(ios.NSMicrophoneUsageDescription).length).toBeGreaterThan(10)
    expect(String(ios.NSSpeechRecognitionUsageDescription).length).toBeGreaterThan(10)
    expect(ios.UILaunchScreen).toEqual({ UIColorName: 'LaunchBackground' })
    expect(ios.UISupportedInterfaceOrientations).toEqual([
      'UIInterfaceOrientationPortrait',
      'UIInterfaceOrientationLandscapeLeft',
      'UIInterfaceOrientationLandscapeRight',
    ])
    expect(iosRaw).not.toContain('NSAllowsArbitraryLoads')
  })

  it('valida entitlements de macOS (App Sandbox + rede + microfone) e iOS (zero capabilities pagas)', () => {
    const macEnt = parsearXmlPlist(readFileSync(join(APPLE_DIR, 'macOS/JogoIdiomasMac.entitlements'), 'utf8'))
    expect(macEnt['com.apple.security.app-sandbox']).toBe(true)
    expect(macEnt['com.apple.security.network.client']).toBe(true)
    expect(macEnt['com.apple.security.device.audio-input']).toBe(true)

    const iosEntRaw = readFileSync(join(APPLE_DIR, 'iOS/JogoIdiomasIOS.entitlements'), 'utf8')
    const iosEnt = parsearXmlPlist(iosEntRaw)
    expect(Object.keys(iosEnt)).toEqual([])

    const capabilitiesPagas = [
      'icloud',
      'aps-environment',
      'application-groups',
      'associated-domains',
      'applesignin',
      'keychain-access-groups',
      'healthkit',
      'homekit',
      'nfc',
      'pass-type-identifiers',
      'carplay',
      'pushkit',
    ]
    const lowered = iosEntRaw.toLowerCase()
    for (const cap of capabilitiesPagas) {
      expect(lowered).not.toContain(cap)
    }
  })

  it('valida Base.xcconfig, Local.xcconfig.example e proteção no .gitignore', () => {
    const baseCfg = readFileSync(join(APPLE_DIR, 'Base.xcconfig'), 'utf8')
    expect(baseCfg).toContain('#include? "Local.xcconfig"')
    expect(baseCfg).toMatch(/^BUNDLE_ID_PREFIX\s*=\s*br\.com\.mnrs\.idiomas\.jogo$/m)
    expect(baseCfg).toMatch(/^DEVELOPMENT_TEAM\s*=\s*$/m)
    expect(baseCfg).toMatch(/^JOGO_ACCESS_CLIENT_ID\s*=\s*$/m)
    expect(baseCfg).toMatch(/^JOGO_ACCESS_CLIENT_SECRET\s*=\s*$/m)
    const includeIdx = baseCfg.indexOf('#include? "Local.xcconfig"')
    expect(baseCfg.indexOf('JOGO_ACCESS_CLIENT_ID =')).toBeLessThan(includeIdx)
    expect(baseCfg.indexOf('JOGO_ACCESS_CLIENT_SECRET =')).toBeLessThan(includeIdx)

    const exampleCfg = readFileSync(join(APPLE_DIR, 'Local.xcconfig.example'), 'utf8')
    expect(exampleCfg).toMatch(/^DEVELOPMENT_TEAM\s*=\s*$/m)
    expect(exampleCfg).toMatch(/^BUNDLE_ID_PREFIX\s*=\s*br\.com\.mnrs\.idiomas\.jogo$/m)
    expect(exampleCfg).toMatch(/^JOGO_ACCESS_CLIENT_ID\s*=\s*$/m)
    expect(exampleCfg).toMatch(/^JOGO_ACCESS_CLIENT_SECRET\s*=\s*$/m)
    expect(exampleCfg.toLowerCase()).toContain('nunca commite')

    expect(existsSync(join(APPLE_DIR, 'Local.xcconfig'))).toBe(false)

    const gitignore = readFileSync(join(APPLE_DIR, '.gitignore'), 'utf8')
    expect(gitignore).toContain('Local.xcconfig')
    expect(gitignore).toContain('WebBundles/')
    expect(gitignore).toContain('*.p12')
    expect(gitignore).toContain('*.mobileprovision')
  })

  it('valida Assets.xcassets (LaunchBackground #e8d9c0 e PNGs válidos sem alpha no AppIcon)', () => {
    const rootJson = JSON.parse(readFileSync(join(APPLE_DIR, 'Assets.xcassets/Contents.json'), 'utf8'))
    expect(rootJson.info?.version).toBe(1)

    const launchJson = JSON.parse(
      readFileSync(join(APPLE_DIR, 'Assets.xcassets/LaunchBackground.colorset/Contents.json'), 'utf8')
    )
    const comp = launchJson.colors[0].color.components
    expect(Math.round(Number(comp.red) * 255)).toBe(0xe8)
    expect(Math.round(Number(comp.green) * 255)).toBe(0xd9)
    expect(Math.round(Number(comp.blue) * 255)).toBe(0xc0)

    const iconDir = join(APPLE_DIR, 'Assets.xcassets/AppIcon.appiconset')
    const iconJson = JSON.parse(readFileSync(join(iconDir, 'Contents.json'), 'utf8'))
    expect(iconJson.images).toHaveLength(ICONE_SLOTS.length)

    const nomesUnicos = new Set<string>()
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

    for (const slot of ICONE_SLOTS) {
      expect(nomesUnicos.has(slot.filename)).toBe(false)
      nomesUnicos.add(slot.filename)

      const arquivo = join(iconDir, slot.filename)
      expect(existsSync(arquivo), `ícone ausente: ${slot.filename}`).toBe(true)
      const buf = readFileSync(arquivo)
      expect(buf.subarray(0, 8).equals(pngSig), `assinatura PNG inválida em ${slot.filename}`).toBe(true)
      expect(buf.subarray(12, 16).toString('ascii')).toBe('IHDR')
      const width = buf.readUInt32BE(16)
      const height = buf.readUInt32BE(20)
      const bitDepth = buf[24]
      const colorType = buf[25]
      expect(width).toBe(slot.pixels)
      expect(height).toBe(slot.pixels)
      expect(bitDepth).toBe(8)
      // colorType === 2: Truecolor RGB sem canal alpha (obrigatório para AppIcon iOS)
      expect(colorType).toBe(2)
    }
  })
})

describe('Validação estática dos fontes Swift e contrato com o jogo web', () => {
  it('mantém delimitadores e diretivas #if/#endif balanceados em todos os arquivos Swift', () => {
    const arquivosSwift = [
      ...ARQUIVOS_SWIFT_COMPARTILHADOS.map(nome => join('Shared', nome)),
      'Tests/AppleRegression.swift',
    ]
    for (const rel of arquivosSwift) {
      const codigo = readFileSync(join(APPLE_DIR, rel), 'utf8')
      const limpo = removerComentariosEStringsSwift(codigo)

      const pilha: string[] = []
      const pares: Record<string, string> = { ')': '(', '}': '{', ']': '[' }
      for (const ch of limpo) {
        if (ch === '(' || ch === '{' || ch === '[') pilha.push(ch)
        else if (ch === ')' || ch === '}' || ch === ']') {
          expect(pilha.pop(), `delimitador desbalanceado "${ch}" em ${rel}`).toBe(pares[ch])
        }
      }
      expect(pilha, `delimitadores abertos sem fechar em ${rel}`).toEqual([])

      const ifs = (codigo.match(/^\s*#if\b/gm) ?? []).length
      const endifs = (codigo.match(/^\s*#endif\b/gm) ?? []).length
      expect(ifs, `#if/#endif desbalanceados em ${rel}`).toBe(endifs)
    }
  })

  it('GameSchemeHandler.swift cobre 206 Range, MIME types, anti-traversal, stop(_:) seguro e API offline 503', () => {
    const src = readFileSync(join(APPLE_DIR, 'Shared/GameSchemeHandler.swift'), 'utf8')

    // Esquema, host, protocolo e cancelamento seguro
    expect(src).toContain('WKURLSchemeHandler')
    expect(src).toContain('static let scheme = "jogo-idiomas"')
    expect(src).toContain('jogo-idiomas://app/jogo/index.html')
    expect(src).toMatch(/func webView\(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask\)/)
    expect(src).toMatch(/func webView\(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask\)/)
    expect(src).toContain('activeTaskIds')
    expect(src).toContain('activeNetworkTasks')
    expect(src).toContain('networkTask?.cancel()')

    // HTTP 206 Partial Content (essencial para MP3 no iOS) e 416
    expect(src).toContain('statusCode: 206')
    expect(src).toContain('statusCode: 416')
    expect(src).toContain('statusCode: 200')
    expect(src).toContain('"Content-Range": "bytes \\(start)-\\(end)/\\(totalSize)"')
    expect(src).toContain('"Accept-Ranges": "bytes"')
    expect(src).toContain('"Content-Length"')
    expect(src).toContain('HTTPURLResponse(')

    // Todos os MIME types exigidos pela entrega
    const mimeEsperados = [
      ['html', 'text/html'],
      ['js', 'javascript'],
      ['mjs', 'javascript'],
      ['css', 'text/css'],
      ['json', 'application/json'],
      ['glb', 'model/gltf-binary'],
      ['gltf', 'model/gltf+json'],
      ['bin', 'application/octet-stream'],
      ['jpg', 'image/jpeg'],
      ['jpeg', 'image/jpeg'],
      ['png', 'image/png'],
      ['webp', 'image/webp'],
      ['svg', 'image/svg+xml'],
      ['mp3', 'audio/mpeg'],
      ['wav', 'audio/wav'],
      ['m4a', 'audio/mp4'],
      ['woff2', 'font/woff2'],
      ['woff', 'font/woff'],
      ['ttf', 'font/ttf'],
      ['otf', 'font/otf'],
      ['wasm', 'application/wasm'],
    ] as const
    for (const [ext, mime] of mimeEsperados) {
      expect(src, `MIME faltando para .${ext}`).toMatch(new RegExp(`"${ext}"\\s*:\\s*"[^"]*${mime.replace('+', '\\+')}`))
    }

    // Proteção contra path traversal e symlinks fora do WebBundle
    expect(src).toContain('".."')
    expect(src).toContain('%2e%2e')
    expect(src).toContain('resolvingSymlinksInPath()')
    expect(src).toContain('hasPrefix(rootPrefix)')

    // Encaminhamento opcional /jogo/api/* sem bloquear modo offline
    expect(src).toContain('/jogo/api')
    expect(src).toContain('JOGO_CLOUD_API_BASE')
    expect(src).toContain('waitsForConnectivity = false')
    expect(src).toContain('timeoutIntervalForRequest = 5')
    expect(src).toContain('HTTPCookieStorage.shared')
    expect(src).toContain('statusCode: 503')
    expect(src).toContain('{\\"erro\\":\\"offline\\"}')
    expect(src).not.toContain('allowFileAccessFromFileURLs')
  })

  it('GameStorageBridge.swift respeita contrato v1, escape JS, escrita atômica e as chaves reais do jogo', () => {
    const src = readFileSync(join(APPLE_DIR, 'Shared/GameStorageBridge.swift'), 'utf8')

    expect(src).toContain('WKScriptMessageHandler')
    expect(src).toContain('static let messageHandlerName = "jogoDadosLocais"')
    expect(src).toContain('static let flushEventName = "jogo:flush-dados"')
    expect(src).toContain('static let fileName = "dados-locais-v1.json"')
    expect(src).toContain('.applicationSupportDirectory')
    expect(src).toContain('withIntermediateDirectories: true')
    expect(src).toContain('isExcludedFromBackup = false')
    expect(src).toContain('.atDocumentStart')
    expect(src).toContain('forMainFrameOnly: true')
    expect(src).toContain('window.__JOGO_APP__')
    expect(src).toContain('window.__JOGO_DADOS_INICIAIS__')
    expect(src).toContain('JSONSerialization')

    // Campos obrigatórios de window.__JOGO_APP__
    for (const campo of [
      'plataforma',
      'perfil',
      'versao',
      'bundleId',
      'esquema',
      'apiBase',
      'dadosLocaisCaminho',
    ]) {
      expect(src).toContain(`"${campo}":`)
    }

    // Escape seguro de caracteres perigosos em JS embutido
    expect(src).toContain('replacingOccurrences(of: "<", with: "\\\\u003c")')
    expect(src).toContain('replacingOccurrences(of: ">", with: "\\\\u003e")')
    expect(src).toContain('replacingOccurrences(of: "\\u{2028}", with: "\\\\u2028")')
    expect(src).toContain('replacingOccurrences(of: "\\u{2029}", with: "\\\\u2029")')

    // Escrita atômica em fila serial dedicada e proibição de apagar save automaticamente
    expect(src).toContain('options: [.atomic]')
    expect(src).toContain('DispatchQueue(')
    expect(src).not.toContain('removeItem(')
    expect(src).not.toContain('limparSeNecessario')

    // Conferência cruzada com as chaves reais usadas em src/ui/*.ts
    const fontesUi = [
      readFileSync(join(REPO_ROOT, 'src/ui/memoria.ts'), 'utf8'),
      readFileSync(join(REPO_ROOT, 'src/ui/conta.ts'), 'utf8'),
      readFileSync(join(REPO_ROOT, 'src/ui/conversa-livre.ts'), 'utf8'),
      readFileSync(join(REPO_ROOT, 'src/ui/painel.ts'), 'utf8'),
      readFileSync(join(REPO_ROOT, 'src/ui/acoes-heroi.ts'), 'utf8'),
    ].join('\n')

    const chavesContrato = [
      'freiburg-memoria-v1',
      'jogo-idiomas:conversa',
      'jogo-idiomas:camadas',
      'jogo-idiomas:carimbosVistos',
      'jogo-idiomas:estiloAndar',
      'jogo-idiomas:conversa-continua',
      'jogo-idiomas:fila',
      'jogo-idiomas:conta',
    ]
    for (const chave of chavesContrato) {
      expect(fontesUi, `chave ${chave} deve existir no código web`).toContain(`'${chave}'`)
      expect(src, `chave ${chave} deve estar na allowlist Swift`).toContain(`"${chave}"`)
    }
    expect(fontesUi).toContain('jogo-idiomas:livro:')
    expect(src).toContain('"jogo-idiomas:livro:"')
  })

  it('GameWebView.swift e JogoIdiomasApp.swift configuram macOS, iOS, áudio, foco, links externos e flush', () => {
    const webViewSrc = readFileSync(join(APPLE_DIR, 'Shared/GameWebView.swift'), 'utf8')
    const appSrc = readFileSync(join(APPLE_DIR, 'Shared/JogoIdiomasApp.swift'), 'utf8')

    // Configuração compartilhada WKWebView
    expect(webViewSrc).toContain('WKWebsiteDataStore.default()')
    expect(webViewSrc).toContain('setURLSchemeHandler(handler, forURLScheme: GameSchemeHandler.scheme)')
    expect(webViewSrc).toContain('mediaTypesRequiringUserActionForPlayback = []')
    expect(webViewSrc).toContain('allowsInlineMediaPlayback = true')
    expect(webViewSrc).not.toContain('allowFileAccessFromFileURLs')
    expect(webViewSrc).toContain('#available(iOS 16.4, macOS 13.3, *)')

    // iOS: AVAudioSession + scrollView travado + abertura externa
    expect(webViewSrc).toContain('AVAudioSession.sharedInstance()')
    expect(webViewSrc).toContain('setCategory(.playback, mode: .default')
    expect(webViewSrc).toContain('scrollView.isScrollEnabled = false')
    expect(webViewSrc).toContain('scrollView.bounces = false')
    expect(webViewSrc).toContain('scrollView.contentInsetAdjustmentBehavior = .never')
    expect(webViewSrc).toContain('UIApplication.shared.open(')

    // macOS: foco inicial de teclado + fullscreen + abertura externa
    expect(webViewSrc).toContain('makeFirstResponder(')
    expect(webViewSrc).toContain('.fullScreenPrimary')
    expect(webViewSrc).toContain('NSWorkspace.shared.open(')
    expect(webViewSrc).toContain('decidePolicyFor navigationAction: WKNavigationAction')

    // Evento de flush no WebView e no App
    expect(webViewSrc).toContain('window.dispatchEvent(new CustomEvent(')
    expect(appSrc).toContain('@main')
    expect(appSrc).toContain('struct JogoIdiomasApp: App')
    expect(appSrc).toContain('.defaultSize(width: 1280, height: 800)')
    expect(appSrc).toContain('.frame(minWidth: 960, minHeight: 640)')
    expect(appSrc).toContain('.ignoresSafeArea()')
    expect(appSrc).toContain('@Environment(\\.scenePhase)')
    expect(appSrc).toContain('.onChange(of: scenePhase) { newPhase in')
    expect(appSrc).toContain('case .inactive, .background:')
    expect(appSrc).toContain('NSApplication.willTerminateNotification')
    expect(appSrc).toContain('UIApplication.willTerminateNotification')
    expect(appSrc).toContain('flushLocalData')
  })

  it('não commita chaves privadas, certificados, perfis de provisionamento nem Team ID real em apple/', () => {
    // Verifica o que pode entrar no git, não Local.xcconfig nem o
    // provisionamento que Xcode legitimamente produz fora do git.
    const listed = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: REPO_ROOT, encoding: 'utf8' })
    expect(listed.status).toBe(0)
    const tracked = listed.stdout.split('\0').filter(Boolean)
    for (const name of tracked) expect(name).not.toMatch(/\.(p12|pfx|mobileprovision|provisionprofile|cer|pem|key)$/i)
    const arquivos = tracked.filter(p => p.startsWith('apple/')).map(p => join(REPO_ROOT, p))
    const extensoesProibidas = /\.(p12|mobileprovision|provisionprofile|cer|pem|key|ipa|xcarchive)$/i

    for (const arquivo of arquivos) {
      const rel = relative(APPLE_DIR, arquivo)
      expect(extensoesProibidas.test(rel), `arquivo sensível proibido: apple/${rel}`).toBe(false)
      expect(rel).not.toBe('Local.xcconfig')

      // Checar apenas arquivos de texto (pular PNGs binários)
      if (rel.endsWith('.png')) continue
      const conteudo = readFileSync(arquivo, 'utf8')
      expect(conteudo).not.toMatch(/BEGIN [A-Z ]*PRIVATE KEY/)
      expect(conteudo).not.toMatch(/sk-ant-[A-Za-z0-9_-]{10,}/)
      expect(conteudo, `DEVELOPMENT_TEAM real encontrado em apple/${rel}`).not.toMatch(
        /^\s*DEVELOPMENT_TEAM\s*=\s*["']?[A-Z0-9]{6,}["']?\s*;?\s*$/m
      )
      expect(conteudo, `JOGO_ACCESS_CLIENT_ID literal encontrado em apple/${rel}`).not.toMatch(
        /^[ \t]*JOGO_ACCESS_CLIENT_ID[ \t]*=[ \t]*[^\s$#]+/m
      )
      expect(conteudo, `JOGO_ACCESS_CLIENT_SECRET literal encontrado em apple/${rel}`).not.toMatch(
        /^[ \t]*JOGO_ACCESS_CLIENT_SECRET[ \t]*=[ \t]*[^\s$#]+/m
      )
    }
  })

  it('configura Service Token do Cloudflare Access somente na camada nativa Swift, sem expor ao JS e disparando jogo:app-ativo', () => {
    const bridgeSrc = readFileSync(join(APPLE_DIR, 'Shared/GameStorageBridge.swift'), 'utf8')
    const schemeSrc = readFileSync(join(APPLE_DIR, 'Shared/GameSchemeHandler.swift'), 'utf8')
    const webViewSrc = readFileSync(join(APPLE_DIR, 'Shared/GameWebView.swift'), 'utf8')
    const appSrc = readFileSync(join(APPLE_DIR, 'Shared/JogoIdiomasApp.swift'), 'utf8')
    const regSrc = readFileSync(join(APPLE_DIR, 'Tests/AppleRegression.swift'), 'utf8')

    // GameAppConfig lê credenciais opcionais e ignora placeholders $(...)
    expect(bridgeSrc).toContain('let accessClientId: String?')
    expect(bridgeSrc).toContain('let accessClientSecret: String?')
    expect(bridgeSrc).toContain('info["JOGO_ACCESS_CLIENT_ID"]')
    expect(bridgeSrc).toContain('info["JOGO_ACCESS_CLIENT_SECRET"]')
    expect(bridgeSrc).toContain('!trimmed.contains("$(")')

    // makeBootstrapUserScript() / window.__JOGO_APP__ nunca expõe credenciais do Access
    const bootstrapMatch = bridgeSrc.match(/func makeBootstrapUserScript\(\)[\s\S]*?return WKUserScript\(/)
    expect(bootstrapMatch).not.toBeNull()
    const bootstrapBody = removerComentariosEStringsSwift(bootstrapMatch![0])
    expect(bootstrapBody).not.toContain('accessClientId')
    expect(bootstrapBody).not.toContain('accessClientSecret')
    expect(bootstrapMatch![0]).not.toContain('"accessClientId"')
    expect(bootstrapMatch![0]).not.toContain('"accessClientSecret"')
    expect(bootstrapMatch![0]).not.toContain('CF-Access')

    // GameSchemeHandler: headers bloqueados da página, injeção segura só para cloudAPIBaseURL HTTPS, cookies e URLSessionConfiguration injetável
    expect(schemeSrc).toContain('"cf-access-client-id"')
    expect(schemeSrc).toContain('"cf-access-client-secret"')
    expect(schemeSrc).toContain('"cf-access-jwt-assertion"')
    expect(schemeSrc).toContain('urlSessionConfiguration: URLSessionConfiguration? = nil')
    expect(schemeSrc).toContain('"CF-Access-Client-Id"')
    expect(schemeSrc).toContain('"CF-Access-Client-Secret"')
    expect(schemeSrc).toContain('matchesCloudAPIBase(targetURL)')
    expect(schemeSrc).toContain('HTTPCookie.cookies(withResponseHeaderFields:')
    expect(schemeSrc).toContain('HTTPCookie.requestHeaderFields(with:')
    expect(schemeSrc).toContain('configuration.httpShouldSetCookies = false')
    expect(schemeSrc).toContain('configuration.urlCache = nil')
    expect(schemeSrc).toContain('targetHost == baseHost')
    expect(schemeSrc).toContain('targetURL.port == baseURL.port')
    expect(schemeSrc).toContain('self.matchesCloudAPIBase(responseURL)')
    expect(schemeSrc).toContain('$0.name == "jogo_sessao"')
    expect(schemeSrc).toContain('!key.lowercased().hasPrefix("cf-access-")')

    // GameWebView e JogoIdiomasApp: passam credenciais ao handler e notificam retorno ao primeiro plano
    expect(webViewSrc).toContain('accessClientId: appConfig.accessClientId')
    expect(webViewSrc).toContain('accessClientSecret: appConfig.accessClientSecret')
    expect(webViewSrc).toContain('func notifyAppActive()')
    expect(webViewSrc).toContain("window.dispatchEvent(new CustomEvent('jogo:app-ativo'))")
    expect(appSrc).toContain('controller?.notifyAppActive()')
    expect((appSrc.match(/controller\.notifyAppActive\(\)/g) ?? []).length).toBeGreaterThanOrEqual(2)

    // AppleRegression.swift cobre URLProtocol, Service Token, cookie jogo_sessao, recusa de 302 e bootstrap sem segredos
    expect(regSrc).toContain('URLProtocol')
    expect(regSrc).toContain('CF-Access-Client-Id')
    expect(regSrc).toContain('CF-Access-Client-Secret')
    expect(regSrc).toContain('jogo_sessao=')
    expect(regSrc).toContain('statusCode: 302')
    expect(regSrc).toContain('wasRedirectedTo:')
    expect(regSrc).toContain('makeBootstrapUserScript()')
  })
})

describe('regressões nativas #685', () => {
  it('serializa stop e callbacks de WebKit no main; I/O da API ocorre na fila de trabalho', () => {
    const swift = readFileSync(join(APPLE_DIR, 'Shared/GameSchemeHandler.swift'), 'utf8')
    expect(swift).toMatch(/func startTask[\s\S]*?dispatchPrecondition\(condition: \.onQueue\(\.main\)\)/)
    expect(swift).toMatch(/func stopTask[\s\S]*?dispatchPrecondition\(condition: \.onQueue\(\.main\)\)/)
    expect(swift).toMatch(/if Self\.isAPIPath\(url\.path\) \{\s*fileQueue\.async[\s\S]*?handleAPIRequest/)
    expect(swift).toMatch(/dispatchPrecondition\(condition: \.onQueue\(\.main\)\)[\s\S]*?task\.didReceive\(response\)[\s\S]*?isTaskActive\(taskId\)[\s\S]*?task\.didReceive\(data\)[\s\S]*?finishTask\(taskId\)[\s\S]*?task\.didFinish\(\)/)
    expect(swift).toContain('completionHandler(nil)')
    expect(swift).toContain('body.count <= Self.maxForwardedBodyBytes')
    expect(swift).toContain('bodyData.count == expectedLength')
  })
  it('ponte v1 preserva parciais, rejeita timestamp inválido e só aceita documento do jogo (não API nem bot)', () => {
    const storage = readFileSync(join(APPLE_DIR, 'Shared/GameStorageBridge.swift'), 'utf8')
    const web = readFileSync(join(APPLE_DIR, 'Shared/GameWebView.swift'), 'utf8')
    expect(storage).toContain('atualizadoEm <= 9_007_199_254_740_991')
    expect(storage).toContain('timestamp >= oldTimestamp')
    expect(storage).toContain('keys.merge(incomingKeys)')
    expect(storage).toContain('!incomingKeys.isEmpty')
    expect(storage).toContain('isValidValue(key, stringValue)')
    expect(storage).toContain('$0.name == "bot" && $0.value == "1"')
    expect(web).toContain('if GameStorageBridge.isGameDocument(url)')
    expect(web).toContain('if navigationAction.targetFrame?.isMainFrame == true')
    expect(web).toContain('refreshBootstrapUserScript()')
    expect(readFileSync(join(APPLE_DIR, 'Shared/JogoIdiomasApp.swift'), 'utf8')).toContain('Window("Jogo de Idiomas", id: "jogo")')
    const app = readFileSync(join(APPLE_DIR, 'Shared/JogoIdiomasApp.swift'), 'utf8')
    expect(app.match(/\.ignoresSafeArea\(\)/g)).toHaveLength(1)
    expect(app).toContain('paperBackground.ignoresSafeArea()')
    expect(storage).not.toContain('fileManager.temporaryDirectory')
  })
  it.skipIf(process.platform !== 'darwin')('executa o Swift real: Range, HTTP, cancelamento, snapshot, escape e reabertura', () => {
    const dir = mkdtempSync(join(tmpdir(), 'apple-regression-'))
    try {
      const bin = join(dir, 'regressoes')
      const compilar = spawnSync('swiftc', ['-swift-version', '5', 'apple/Shared/GameSchemeHandler.swift',
        'apple/Shared/GameStorageBridge.swift', 'apple/Tests/AppleRegression.swift', '-o', bin],
      { cwd: REPO_ROOT, encoding: 'utf8', timeout: 120_000 })
      expect(compilar.status, compilar.stderr).toBe(0)
      const rodar = spawnSync(bin, [], { encoding: 'utf8', timeout: 30_000 })
      expect(rodar.status, rodar.stderr).toBe(0)
      expect(rodar.stdout).toContain('AppleRegression OK')
    } finally { rmSync(dir, { recursive: true, force: true }) }
  }, 160_000)
})
