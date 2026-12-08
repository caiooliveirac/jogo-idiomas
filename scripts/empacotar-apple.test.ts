import { afterEach, describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  ORIGEM_FALLBACK_653,
  auditarBundleOffline,
  classificarBuildIOS,
  coletarReferenciasObrigatorias,
  detectarAmbienteApple,
  empacotarApple,
  inspecionarApp,
  resolverPacoteLeve653,
  sha256Buffer,
} from './empacotar-apple.mjs'

const tempDirs: string[] = []

function criarDirTemp(prefixo = 'empacotar-apple-test-'): string {
  const dir = mkdtempSync(join(tmpdir(), prefixo))
  tempDirs.push(dir)
  return dir
}

function gravar(base: string, rel: string, conteudo: string | Buffer): string {
  const full = join(base, rel)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, conteudo)
  return full
}

const REFERENCIAS_FIXTURE = {
  cidades: ['freiburg', 'strasbourg'],
  modelos: ['frau_hug', 'anim/heroi', 'interior/wein_mesa'],
  texturas: ['chao_freiburg.jpg', 'agua_normal1.jpg'],
  arquivosObrigatorios: [
    'modelos/frau_hug.glb',
    'modelos/anim/heroi.glb',
    'modelos/interior/wein_mesa.glb',
    'texturas/chao_freiburg.jpg',
    'texturas/agua_normal1.jpg',
  ],
}

function criarDistFixture(root: string): string {
  const dist = join(root, 'dist')
  const mp3Buf = Buffer.from('ID3-fake-mp3-hug-zjgggl')
  gravar(dist, 'index.html', `<!doctype html><html><head><style>body{font:15px system-ui,-apple-system,sans-serif}</style><script type="module" src="/jogo/assets/index-abc.js"></script><link rel="stylesheet" href="/jogo/assets/main-abc.css"></head><body></body></html>`)
  gravar(dist, 'assets/index-abc.js', `const __vite__mapDeps=(i,m,d=["assets/main-abc.js","assets/main-abc.css"])=>i.map(x=>d[x]);console.log("ok")`)
  gravar(dist, 'assets/main-abc.js', `export const ok = true`)
  gravar(dist, 'assets/main-abc.css', `body { font-family: Georgia, serif; }`)
  gravar(dist, 'modelos/frau_hug.glb', Buffer.from('GLB-DESKTOP-FRAU-HUG-FULL-QUALITY'))
  gravar(dist, 'modelos/anim/heroi.glb', Buffer.from('GLB-DESKTOP-ANIM-HEROI'))
  gravar(dist, 'modelos/interior/wein_mesa.glb', Buffer.from('GLB-DESKTOP-INTERIOR-WEIN-MESA'))
  gravar(dist, 'texturas/chao_freiburg.jpg', Buffer.from('JPG-DESKTOP-CHAO'))
  gravar(dist, 'texturas/agua_normal1.jpg', Buffer.from('JPG-DESKTOP-AGUA'))
  gravar(dist, 'voz/hug-zjgggl.mp3', mp3Buf)
  gravar(dist, 'voz/manifest.json', JSON.stringify({
    v: 1,
    clips: [
      { id: 'hug-zjgggl', file: 'hug-zjgggl.mp3', bytes: mp3Buf.byteLength, sha256: sha256Buffer(mp3Buf) },
      { id: 'lena-sem-mp3', file: 'lena-sem-mp3.mp3' },
    ],
  }, null, 2))
  return dist
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('coletarReferenciasObrigatorias', () => {
  it('deriva dinamicamente as cidades, modelos, animações, interiores e texturas do conteúdo real', () => {
    const refs = coletarReferenciasObrigatorias()
    expect(refs.cidades).toEqual(expect.arrayContaining(['freiburg', 'strasbourg', 'kyoto', 'cairo', 'xian']))
    expect(refs.modelos).toContain('frau_hug')
    expect(refs.modelos).toContain('hug_brezel')
    expect(refs.modelos).toContain('baker_basket')
    expect(refs.modelos).toContain('anim/heroi')
    expect(refs.modelos.some(m => m.startsWith('interior/'))).toBe(true)
    expect(refs.texturas).toEqual(expect.arrayContaining([
      'chao_paralelepipedo.jpg',
      'chao_freiburg.jpg',
      'agua_normal1.jpg',
      'agua_normal2.jpg',
      'mosaico_brezel.jpg',
    ]))
  })
})

describe('resolverPacoteLeve653 e empacotarApple', () => {
  it('usa fallback explícito sobre dist/ quando a #653 ainda não está presente', () => {
    const root = criarDirTemp()
    criarDistFixture(root)

    const res = empacotarApple({
      rootDir: root,
      referencias: REFERENCIAS_FIXTURE,
      env: {},
      platform: 'linux',
      probes: { temXcodebuild: false, versaoXcode: null, identidadesCodesign: [] },
    })

    expect(res.ios.pacote653.encontrado).toBe(false)
    expect(res.ios.manifesto.perfil).toBe('leve')
    expect(res.ios.manifesto.origemPacoteLeve).toBe(ORIGEM_FALLBACK_653)
    expect(res.ios.manifesto.pacoteLeve653).toMatchObject({ consumido: false, modo: 'fallback' })
    expect(res.macos.manifesto.perfil).toBe('desktop')
    expect(res.macos.manifesto.origemPacoteLeve).toBe('desktop-dist')
    expect(res.ios.manifesto.auditoria.ok).toBe(true)
    expect(res.macos.manifesto.auditoria.ok).toBe(true)
    // Verifica sincronização em apple/WebBundles/{macos,ios}
    const manIosSync = JSON.parse(readFileSync(join(root, 'apple/WebBundles/ios/apple-bundle-manifest.json'), 'utf8'))
    expect(manIosSync.origemPacoteLeve).toBe(ORIGEM_FALLBACK_653)
    expect(manIosSync.perfil).toBe('leve')
  })

  it('consome fixture de diretório completo da #653 preservando bytes intactos no iOS e desktop no macOS', () => {
    const root = criarDirTemp()
    criarDistFixture(root)
    const dirLeve = join(root, 'dist-leve')
    const glbLeve = Buffer.from('GLB-LEVE-653-HUG')
    const chaoLeve = Buffer.from('JPG-LEVE-653-CHAO')
    const mp3Buf = Buffer.from('ID3-fake-mp3-hug-zjgggl')
    gravar(dirLeve, 'index.html', readFileSync(join(root, 'dist/index.html')))
    gravar(dirLeve, 'assets/index-abc.js', readFileSync(join(root, 'dist/assets/index-abc.js')))
    gravar(dirLeve, 'assets/main-abc.js', readFileSync(join(root, 'dist/assets/main-abc.js')))
    gravar(dirLeve, 'assets/main-abc.css', readFileSync(join(root, 'dist/assets/main-abc.css')))
    gravar(dirLeve, 'modelos/frau_hug.glb', glbLeve)
    gravar(dirLeve, 'modelos/anim/heroi.glb', Buffer.from('GLB-LEVE-653-ANIM'))
    gravar(dirLeve, 'modelos/interior/wein_mesa.glb', Buffer.from('GLB-LEVE-653-INTERIOR'))
    gravar(dirLeve, 'texturas/chao_freiburg.jpg', chaoLeve)
    gravar(dirLeve, 'texturas/agua_normal1.jpg', Buffer.from('JPG-LEVE-653-AGUA'))
    gravar(dirLeve, 'voz/hug-zjgggl.mp3', mp3Buf)
    gravar(dirLeve, 'voz/manifest.json', readFileSync(join(root, 'dist/voz/manifest.json')))

    // Auto-detecção de dist-leve/ sem precisar passar --pacote-leve
    const res = empacotarApple({
      rootDir: root,
      referencias: REFERENCIAS_FIXTURE,
      env: {},
      platform: 'linux',
      probes: { temXcodebuild: false, versaoXcode: null, identidadesCodesign: [] },
    })

    expect(res.ios.pacote653.encontrado).toBe(true)
    expect(res.ios.manifesto.origemPacoteLeve).toContain('pacote-leve-653')
    // Bytes exatos da #653 sem reprocessamento
    expect(readFileSync(join(root, 'dist-apple/ios/web/modelos/frau_hug.glb'))).toEqual(glbLeve)
    expect(readFileSync(join(root, 'apple/WebBundles/ios/texturas/chao_freiburg.jpg'))).toEqual(chaoLeve)
    // macOS mantém os arquivos desktop originais de dist/
    expect(readFileSync(join(root, 'dist-apple/macos/web/modelos/frau_hug.glb')).toString()).toBe('GLB-DESKTOP-FRAU-HUG-FULL-QUALITY')
    const entradaHug = res.ios.manifesto.arquivos.find((a: { caminho: string }) => a.caminho === 'modelos/frau_hug.glb')
    expect(entradaHug?.origem).toBe('pacote-leve-653')
  })

  it('consome manifesto JSON parcial da #653 via PACOTE_LEVE_653 sobrepondo apenas os arquivos listados e completando obrigatórios', () => {
    const root = criarDirTemp()
    criarDistFixture(root)
    const dirArquivos653 = join(root, 'saida-653')
    const glbOtimizado = Buffer.from('GLB-653-OTIMIZADO-EXTERNO')
    gravar(dirArquivos653, 'hug-leve.glb', glbOtimizado)
    const manifesto653 = gravar(root, 'dist/pacote-leve.json', JSON.stringify({
      id: 'pacote-leve-653:v1',
      baseDir: '../saida-653',
      parcial: true,
      arquivos: [
        { caminho: 'modelos/frau_hug.glb', origem: 'hug-leve.glb' },
      ],
    }))

    const resolvido = resolverPacoteLeve653({ rootDir: root, env: { PACOTE_LEVE_653: manifesto653 } })
    expect(resolvido.encontrado).toBe(true)
    expect(resolvido.modo).toBe('manifesto-json')
    expect(resolvido.parcial).toBe(true)

    const res = empacotarApple({
      rootDir: root,
      referencias: REFERENCIAS_FIXTURE,
      env: { PACOTE_LEVE_653: manifesto653 },
      platform: 'linux',
      probes: { temXcodebuild: false, versaoXcode: null, identidadesCodesign: [] },
    })

    expect(res.ios.manifesto.origemPacoteLeve).toBe('pacote-leve-653:v1')
    expect(res.ios.manifesto.pacoteLeve653).toMatchObject({ consumido: true, modo: 'manifesto-json', parcial: true })
    expect(readFileSync(join(root, 'dist-apple/ios/web/modelos/frau_hug.glb'))).toEqual(glbOtimizado)
    const hugEntry = res.ios.manifesto.arquivos.find((a: { caminho: string }) => a.caminho === 'modelos/frau_hug.glb')
    const animEntry = res.ios.manifesto.arquivos.find((a: { caminho: string }) => a.caminho === 'modelos/anim/heroi.glb')
    expect(hugEntry?.origem).toBe('pacote-leve-653')
    expect(animEntry?.origem).toBe('dist-complemento')
  })

  it('falha explicitamente se --pacote-leve apontar para caminho inexistente', () => {
    const root = criarDirTemp()
    expect(() => resolverPacoteLeve653({ rootDir: root, pacoteLeveArg: 'nao-existe-653' })).toThrow(/não encontrado/i)
  })

  it('aborta empacotarApple antes de sincronizar se a auditoria offline reprovar', () => {
    const root = criarDirTemp()
    const dist = criarDistFixture(root)
    rmSync(join(dist, 'modelos/anim/heroi.glb'))

    expect(() => empacotarApple({
      rootDir: root,
      referencias: REFERENCIAS_FIXTURE,
      env: {},
      platform: 'linux',
      probes: { temXcodebuild: false, versaoXcode: null, identidadesCodesign: [] },
    })).toThrow(/Auditoria offline macOS falhou/)
  })

  it('grava evidências resumidas sem duplicar binários .glb ou .mp3', () => {
    const root = criarDirTemp()
    criarDistFixture(root)
    const evDir = join(root, 'evidencias-test')

    empacotarApple({
      rootDir: root,
      referencias: REFERENCIAS_FIXTURE,
      env: {},
      evidenciasDir: evDir,
      platform: 'linux',
      probes: { temXcodebuild: false, versaoXcode: null, identidadesCodesign: [] },
    })

    const rel = JSON.parse(readFileSync(join(evDir, 'relatorio-artefatos.json'), 'utf8'))
    const mac = JSON.parse(readFileSync(join(evDir, 'bundle-macos-resumo.json'), 'utf8'))
    const ios = JSON.parse(readFileSync(join(evDir, 'bundle-ios-resumo.json'), 'utf8'))
    expect(rel.macos.appGerado).toBe(false)
    expect(mac.auditoria.ok).toBe(true)
    expect(ios.origemPacoteLeve).toBe(ORIGEM_FALLBACK_653)
    expect(mac.arquivos).toBeUndefined()
    expect(ios.arquivos).toBeUndefined()
  })
})

describe('auditarBundleOffline', () => {
  it('reprova bundle quando falta um .glb obrigatório', () => {
    const root = criarDirTemp()
    const dist = criarDistFixture(root)
    rmSync(join(dist, 'modelos/frau_hug.glb'))

    const audit = auditarBundleOffline(dist, { rootDir: root, referencias: REFERENCIAS_FIXTURE })
    expect(audit.ok).toBe(false)
    expect(audit.ausentes).toContain('modelos/frau_hug.glb')
  })

  it('reprova bundle quando falta um .mp3 declarado com bytes > 0 em voz/manifest.json', () => {
    const root = criarDirTemp()
    const dist = criarDistFixture(root)
    rmSync(join(dist, 'voz/hug-zjgggl.mp3'))

    const audit = auditarBundleOffline(dist, { rootDir: root, referencias: REFERENCIAS_FIXTURE })
    expect(audit.ok).toBe(false)
    expect(audit.ausentes).toContain('voz/hug-zjgggl.mp3')
  })

  it('reprova bundle quando surge fonte remota ou URL externa obrigatória em HTML ou CSS', () => {
    const root = criarDirTemp()
    const dist = criarDistFixture(root)
    gravar(dist, 'index.html', `<!doctype html><html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter"><script type="module" src="/jogo/assets/index-abc.js"></script></head><body></body></html>`)
    gravar(dist, 'assets/main-abc.css', `@import url('https://cdn.example.com/theme.css'); @font-face { font-family: X; src: url(https://cdn.example.com/x.woff2); }`)

    const audit = auditarBundleOffline(dist, { rootDir: root, referencias: REFERENCIAS_FIXTURE })
    expect(audit.ok).toBe(false)
    expect(audit.referenciasExternas.length).toBeGreaterThanOrEqual(3)
    expect(audit.referenciasExternas.some((r: { url: string }) => r.url.includes('fonts.googleapis.com'))).toBe(true)
    expect(audit.referenciasExternas.some((r: { tipo: string }) => r.tipo === '@import')).toBe(true)
    expect(audit.referenciasExternas.some((r: { tipo: string }) => r.tipo === '@font-face')).toBe(true)
  })
})

describe('classificarBuildIOS e detectarAmbienteApple (honestidade de artefatos)', () => {
  it('classifica honestamente ambiente Linux sem macOS/Xcode/identidade Apple', () => {
    const root = criarDirTemp()
    gravar(root, 'dist-apple/macos/web/index.html', '<html></html>')
    gravar(root, 'dist-apple/ios/web/index.html', '<html></html>')
    gravar(root, 'apple/instalar-mac-iphone.sh', '#!/bin/sh\n')

    const rel = detectarAmbienteApple({
      rootDir: root,
      platform: 'linux',
      env: {},
      probes: { temXcodebuild: false, versaoXcode: null, identidadesCodesign: [] },
    })

    expect(rel.macos.appGerado).toBe(false)
    expect(rel.macos.instalavelNoMac).toBe(false)
    expect(rel.ios.buildAssinadaInstalavel).toBe(false)
    expect(rel.motivo).toBe('ambiente Linux sem macOS/Xcode/identidade Apple')
    expect(rel.artefatosGerados).toContain('dist-apple/macos/web')
    expect(rel.artefatosGerados).toContain('dist-apple/ios/web')
    expect(rel.artefatosGerados).toContain('apple/instalar-mac-iphone.sh')
    expect(rel.artefatosGerados).not.toContain('dist-apple/macos/JogoIdiomas.app')
  })

  it('NUNCA classifica build de simulador (iphonesimulator) como instalável no iPhone', () => {
    const c = classificarBuildIOS({
      platform: 'darwin',
      temXcodebuild: true,
      teamId: 'ABCDE12345',
      identidadesCodesign: ['Apple Development: Caio (ABCDE12345)'],
      sdk: 'iphonesimulator',
      assinada: true,
      artefatoPath: '/tmp/JogoIdiomas.app',
    })
    expect(c.buildAssinadaInstalavel).toBe(false)
    expect(c.simuladorOuSemAssinatura).toBe(true)
    expect(c.tipoBuild).toBe('simulador')
  })

  it('NUNCA classifica IPA ou app sem assinatura como instalável no iPhone', () => {
    const c = classificarBuildIOS({
      platform: 'darwin',
      temXcodebuild: true,
      teamId: 'ABCDE12345',
      identidadesCodesign: ['Apple Development: Caio (ABCDE12345)'],
      sdk: 'iphoneos',
      assinada: false,
      artefatoPath: '/tmp/JogoIdiomas-unsigned.ipa',
    })
    expect(c.buildAssinadaInstalavel).toBe(false)
    expect(c.simuladorOuSemAssinatura).toBe(true)
    expect(c.tipoBuild).toBe('nao-assinada')
  })

  it('não confunde o resultado de codesign com instalação autorizada no iPhone', () => {
    const base = {
      platform: 'darwin', temXcodebuild: true, sdk: 'iphoneos', assinada: true,
      artefatoPath: '/tmp/JogoIdiomas.app',
    }
    expect(classificarBuildIOS(base).buildAssinadaInstalavel).toBe(false)
    const inspecao = { compilado: true, assinaturaVerificada: true, provisionamentoPresente: true }
    const c = classificarBuildIOS({ ...base, inspecao })
    expect(c.buildAssinadaVerificada).toBe(true)
    expect(c.buildAssinadaInstalavel).toBe(false)
    expect(classificarBuildIOS({ ...base, inspecao, instalado: true }).buildAssinadaInstalavel).toBe(true)
    expect(classificarBuildIOS({ ...base, inspecao: { ...inspecao, provisionamentoPresente: false }, instalado: true }).buildAssinadaInstalavel).toBe(false)
    expect(classificarBuildIOS({ ...base, inspecao, artefatoPath: 'x.ipa', instalado: true }).buildAssinadaInstalavel).toBe(false)
  })

  it('inspeção exige binário, plataforma correta, manifesto atual e assinatura', () => {
    const root = criarDirTemp()
    const app = join(root, 'JogoIdiomas.app')
    const web = join(root, 'web')
    gravar(app, 'Info.plist', 'fixture')
    gravar(web, 'apple-bundle-manifest.json', '{"hash":"atual"}')
    gravar(app, 'WebBundle/apple-bundle-manifest.json', '{"hash":"atual"}')
    const executar = (plataforma: string, assinatura = true) => (cmd: string) => ({
      status: cmd === 'codesign' && !assinatura ? 1 : 0,
      stdout: cmd === 'plutil' ? 'JogoIdiomasIOS' : 'platform ' + plataforma,
    })
    expect(inspecionarApp(app, 'ios', web, executar('IOS')).compilado).toBe(false)
    gravar(app, 'JogoIdiomasIOS', 'não é binário')
    expect(inspecionarApp(app, 'ios', web, executar('IOS')).compilado).toBe(false)
    gravar(app, 'JogoIdiomasIOS', Buffer.from('cffaedfe000000000000000000000000', 'hex'))
    expect(inspecionarApp(app, 'ios', web, executar('IOSSIMULATOR')).compilado).toBe(false)
    // Binário de fixture, não um app real. Sondas nativas stubadas para testar classificação.
    expect(inspecionarApp(app, 'ios', web, executar('IOS', false))).toEqual({
      compilado: true, assinaturaVerificada: false, provisionamentoPresente: false,
    })
    gravar(app, 'WebBundle/apple-bundle-manifest.json', '{"hash":"antigo"}')
    expect(inspecionarApp(app, 'ios', web, executar('IOS')).compilado).toBe(false)
  })
})

describe('regressões #685: integridade e instalação local', () => {
  it('não aceita manifesto explícito inválido do diretório #653 nem lista vazia', () => {
    const root = criarDirTemp()
    const pacote = join(root, 'dist-leve')
    gravar(pacote, 'index.html', '<html>')
    gravar(pacote, 'manifest.json', '{"arquivos":["ausente.js"]}')
    expect(() => resolverPacoteLeve653({ rootDir: root, pacoteLeveArg: pacote })).toThrow(/ausentes/)
    gravar(pacote, 'manifest.json', '{"arquivos":[]}')
    expect(() => resolverPacoteLeve653({ rootDir: root, pacoteLeveArg: pacote })).toThrow(/vazio/)
    gravar(pacote, 'manifest.json', '{"arquivos":["index.html","index.html"]}')
    expect(() => resolverPacoteLeve653({ rootDir: root, pacoteLeveArg: pacote })).toThrow(/duplicados/)
  })

  it('reprova áudio existente mas divergente do manifesto pré-gravado', () => {
    const root = criarDirTemp()
    const dist = criarDistFixture(root)
    gravar(dist, 'voz/hug-zjgggl.mp3', Buffer.from('outro conteúdo não vazio'))
    expect(auditarBundleOffline(dist, { referencias: REFERENCIAS_FIXTURE }).falhas.join(' ')).toMatch(/sha256/)
  })

  it('reprova fonte local referenciada mas ausente; resolve paths relativos ao CSS', () => {
    const root = criarDirTemp()
    const dist = criarDistFixture(root)
    gravar(dist, 'assets/main-abc.css', '@font-face { font-family: Local; src: url(../fontes/local.woff2); }')
    expect(auditarBundleOffline(dist, { referencias: REFERENCIAS_FIXTURE }).ausentes).toContain('fontes/local.woff2')
    gravar(dist, 'fontes/local.woff2', 'fixture')
    expect(auditarBundleOffline(dist, { referencias: REFERENCIAS_FIXTURE }).ok).toBe(true)
  })

  it('instalador e compilador usam os nomes reais do produto e reconstroem o web bundle', () => {
    const shell = readFileSync('apple/instalar-mac-iphone.sh', 'utf8')
    const js = readFileSync('scripts/empacotar-apple.mjs', 'utf8')
    const pbx = readFileSync('apple/JogoIdiomas.xcodeproj/project.pbxproj', 'utf8')
    for (const [sdk, produto] of [['Release', 'JogoIdiomasMac'], ['Release-iphoneos', 'JogoIdiomasIOS']]) {
      expect(pbx).toContain('path = ' + produto + '.app')
      for (const src of [shell, js]) expect(src).toContain('Build/Products/' + sdk + '/' + produto + '.app')
    }
    expect(shell).toContain('PACOTE_ARGS=(--build)')
    expect(shell).toContain('! -f "$LOCAL_XCCONFIG"')
    expect(shell).toContain('--relatorio-local --instalado-ios')
    expect(shell.indexOf('xcrun devicectl device install app')).toBeLessThan(shell.indexOf('--relatorio-local --instalado-ios'))
  })
})
