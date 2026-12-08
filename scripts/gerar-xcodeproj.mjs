#!/usr/bin/env node
// Gerador determinístico do projeto Xcode (apple/JogoIdiomas.xcodeproj), schemes compartilhados
// e catálogo de assets (apple/Assets.xcassets) em Node puro, sem Xcode local nem dependências externas.
// Uso:
//   node scripts/gerar-xcodeproj.mjs            # gera/atualiza arquivos em apple/
//   node scripts/gerar-xcodeproj.mjs --checar   # verifica sem gravar (sai 1 se houver diferença)
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync, inflateSync } from 'node:zlib'

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
export const REPO_ROOT = resolve(SCRIPT_DIR, '..')
export const APPLE_DIR = join(REPO_ROOT, 'apple')

const UUID_SALT = 'jogo-idiomas-xcodeproj-v1:'

/**
 * Gera UUID determinístico no formato hexadecimal de 24 caracteres maiúsculos do Xcode.
 */
export function criarGeradorIds() {
  const porChave = new Map()
  const usados = new Map()

  return function id(chave) {
    if (porChave.has(chave)) return porChave.get(chave)
    const uuid = createHash('sha256')
      .update(UUID_SALT + chave)
      .digest('hex')
      .slice(0, 24)
      .toUpperCase()
    if (usados.has(uuid) && usados.get(uuid) !== chave) {
      throw new Error(`Colisão de UUID no pbxproj entre "${usados.get(uuid)}" e "${chave}"`)
    }
    porChave.set(chave, uuid)
    usados.set(uuid, chave)
    return uuid
  }
}

/**
 * Serializa string para formato NeXTSTEP/OpenStep ASCII plist usado em `project.pbxproj`.
 */
export function pbxStr(valor) {
  const s = String(valor)
  if (s.length > 0 && /^[A-Za-z0-9_./]+$/.test(s) && !s.includes('//') && !s.includes('/*') && !s.includes('*/')) {
    return s
  }
  const escapado = s
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
  return `"${escapado}"`
}

function formatarBuildSettings(settings, indent = '\t\t\t\t') {
  const chaves = Object.keys(settings).sort()
  const linhas = []
  for (const chave of chaves) {
    const val = settings[chave]
    if (Array.isArray(val)) {
      linhas.push(`${indent}${pbxStr(chave)} = (`)
      for (const item of val) {
        linhas.push(`${indent}\t${pbxStr(item)},`)
      }
      linhas.push(`${indent});`)
    } else {
      linhas.push(`${indent}${pbxStr(chave)} = ${pbxStr(val)};`)
    }
  }
  return linhas.join('\n')
}

function scriptCopiarWebBundle(perfilPasta) {
  return [
    'set -eu',
    `BUNDLE_SRC="\${SRCROOT}/WebBundles/${perfilPasta}"`,
    'BUNDLE_DST="${TARGET_BUILD_DIR}/${UNLOCALIZED_RESOURCES_FOLDER_PATH}/WebBundle"',
    '',
    'if [ ! -d "${BUNDLE_SRC}" ] || [ ! -f "${BUNDLE_SRC}/index.html" ]; then',
    '  echo "error: WebBundle ausente em ${BUNDLE_SRC} (index.html nao encontrado). Rode \'npm run apple:pacote\' na raiz do repositorio antes de compilar este target no Xcode." >&2',
    '  exit 1',
    'fi',
    '',
    'mkdir -p "${BUNDLE_DST}"',
    'rsync -a --delete --exclude ".DS_Store" "${BUNDLE_SRC}/" "${BUNDLE_DST}/"',
    '',
  ].join('\n')
}

export const ARQUIVOS_SWIFT_COMPARTILHADOS = [
  'GameSchemeHandler.swift',
  'GameStorageBridge.swift',
  'GameWebView.swift',
  'JogoIdiomasApp.swift',
]

/**
 * Monta o conteúdo completo de `apple/JogoIdiomas.xcodeproj/project.pbxproj`
 * e devolve também os UUIDs dos targets para sincronização com os `.xcscheme`.
 */
export function gerarPbxproj() {
  const id = criarGeradorIds()

  // IDs centrais do projeto
  const projectId = id('project:JogoIdiomas')
  const projectConfigListId = id('configList:project')
  const projectDebugId = id('config:project:Debug')
  const projectReleaseId = id('config:project:Release')

  // Grupos
  const mainGroupId = id('group:main')
  const sharedGroupId = id('group:Shared')
  const macGroupId = id('group:macOS')
  const iosGroupId = id('group:iOS')
  const productsGroupId = id('group:Products')

  // Referências de arquivo
  const swiftFiles = ARQUIVOS_SWIFT_COMPARTILHADOS.map((nome) => ({
    nome,
    fileRefId: id(`file:Shared/${nome}`),
    macBuildFileId: id(`buildFile:mac:Shared/${nome}`),
    iosBuildFileId: id(`buildFile:ios:Shared/${nome}`),
  }))

  const assetsFileId = id('file:Assets.xcassets')
  const macAssetsBuildId = id('buildFile:mac:Assets.xcassets')
  const iosAssetsBuildId = id('buildFile:ios:Assets.xcassets')

  const baseXcconfigId = id('file:Base.xcconfig')
  const localExampleXcconfigId = id('file:Local.xcconfig.example')
  const macInfoPlistId = id('file:macOS/Info.plist')
  const macEntitlementsId = id('file:macOS/JogoIdiomasMac.entitlements')
  const iosInfoPlistId = id('file:iOS/Info.plist')
  const iosEntitlementsId = id('file:iOS/JogoIdiomasIOS.entitlements')

  const macProductId = id('product:JogoIdiomasMac.app')
  const iosProductId = id('product:JogoIdiomasIOS.app')

  // Targets e suas fases
  const macTargetId = id('target:JogoIdiomasMac')
  const macConfigListId = id('configList:JogoIdiomasMac')
  const macDebugId = id('config:JogoIdiomasMac:Debug')
  const macReleaseId = id('config:JogoIdiomasMac:Release')
  const macSourcesPhaseId = id('phase:mac:Sources')
  const macFrameworksPhaseId = id('phase:mac:Frameworks')
  const macResourcesPhaseId = id('phase:mac:Resources')
  const macWebBundlePhaseId = id('phase:mac:CopyWebBundle')

  const iosTargetId = id('target:JogoIdiomasIOS')
  const iosConfigListId = id('configList:JogoIdiomasIOS')
  const iosDebugId = id('config:JogoIdiomasIOS:Debug')
  const iosReleaseId = id('config:JogoIdiomasIOS:Release')
  const iosSourcesPhaseId = id('phase:ios:Sources')
  const iosFrameworksPhaseId = id('phase:ios:Frameworks')
  const iosResourcesPhaseId = id('phase:ios:Resources')
  const iosWebBundlePhaseId = id('phase:ios:CopyWebBundle')

  // Seção PBXBuildFile
  const buildFileEntries = [
    ...swiftFiles.map((f) => ({
      uuid: f.macBuildFileId,
      line: `\t\t${f.macBuildFileId} /* ${f.nome} in Sources (macOS) */ = {isa = PBXBuildFile; fileRef = ${f.fileRefId} /* ${f.nome} */; };`,
    })),
    ...swiftFiles.map((f) => ({
      uuid: f.iosBuildFileId,
      line: `\t\t${f.iosBuildFileId} /* ${f.nome} in Sources (iOS) */ = {isa = PBXBuildFile; fileRef = ${f.fileRefId} /* ${f.nome} */; };`,
    })),
    {
      uuid: macAssetsBuildId,
      line: `\t\t${macAssetsBuildId} /* Assets.xcassets in Resources (macOS) */ = {isa = PBXBuildFile; fileRef = ${assetsFileId} /* Assets.xcassets */; };`,
    },
    {
      uuid: iosAssetsBuildId,
      line: `\t\t${iosAssetsBuildId} /* Assets.xcassets in Resources (iOS) */ = {isa = PBXBuildFile; fileRef = ${assetsFileId} /* Assets.xcassets */; };`,
    },
  ].sort((a, b) => a.uuid.localeCompare(b.uuid))

  // Seção PBXFileReference
  const fileRefEntries = [
    ...swiftFiles.map((f) => ({
      uuid: f.fileRefId,
      line: `\t\t${f.fileRefId} /* ${f.nome} */ = {isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = ${pbxStr(f.nome)}; sourceTree = "<group>"; };`,
    })),
    {
      uuid: assetsFileId,
      line: `\t\t${assetsFileId} /* Assets.xcassets */ = {isa = PBXFileReference; lastKnownFileType = folder.assetcatalog; path = Assets.xcassets; sourceTree = "<group>"; };`,
    },
    {
      uuid: baseXcconfigId,
      line: `\t\t${baseXcconfigId} /* Base.xcconfig */ = {isa = PBXFileReference; lastKnownFileType = text.xcconfig; path = Base.xcconfig; sourceTree = "<group>"; };`,
    },
    {
      uuid: localExampleXcconfigId,
      line: `\t\t${localExampleXcconfigId} /* Local.xcconfig.example */ = {isa = PBXFileReference; lastKnownFileType = text.xcconfig; path = Local.xcconfig.example; sourceTree = "<group>"; };`,
    },
    {
      uuid: macInfoPlistId,
      line: `\t\t${macInfoPlistId} /* macOS/Info.plist */ = {isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = Info.plist; sourceTree = "<group>"; };`,
    },
    {
      uuid: macEntitlementsId,
      line: `\t\t${macEntitlementsId} /* macOS/JogoIdiomasMac.entitlements */ = {isa = PBXFileReference; lastKnownFileType = text.plist.entitlements; path = JogoIdiomasMac.entitlements; sourceTree = "<group>"; };`,
    },
    {
      uuid: iosInfoPlistId,
      line: `\t\t${iosInfoPlistId} /* iOS/Info.plist */ = {isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = Info.plist; sourceTree = "<group>"; };`,
    },
    {
      uuid: iosEntitlementsId,
      line: `\t\t${iosEntitlementsId} /* iOS/JogoIdiomasIOS.entitlements */ = {isa = PBXFileReference; lastKnownFileType = text.plist.entitlements; path = JogoIdiomasIOS.entitlements; sourceTree = "<group>"; };`,
    },
    {
      uuid: macProductId,
      line: `\t\t${macProductId} /* JogoIdiomasMac.app */ = {isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = JogoIdiomasMac.app; sourceTree = BUILT_PRODUCTS_DIR; };`,
    },
    {
      uuid: iosProductId,
      line: `\t\t${iosProductId} /* JogoIdiomasIOS.app */ = {isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = JogoIdiomasIOS.app; sourceTree = BUILT_PRODUCTS_DIR; };`,
    },
  ].sort((a, b) => a.uuid.localeCompare(b.uuid))

  // Build settings do projeto
  const projectCommonSettings = {
    ALWAYS_SEARCH_USER_PATHS: 'NO',
    CLANG_ANALYZER_NONNULL: 'YES',
    CLANG_CXX_LANGUAGE_STANDARD: 'gnu++20',
    CLANG_ENABLE_MODULES: 'YES',
    CLANG_ENABLE_OBJC_ARC: 'YES',
    CLANG_ENABLE_OBJC_WEAK: 'YES',
    CODE_SIGN_STYLE: 'Automatic',
    COPY_PHASE_STRIP: 'NO',
    CURRENT_PROJECT_VERSION: '1',
    ENABLE_STRICT_OBJC_MSGSEND: 'YES',
    ENABLE_USER_SCRIPT_SANDBOXING: 'NO',
    GCC_C_LANGUAGE_STANDARD: 'gnu17',
    GCC_NO_COMMON_BLOCKS: 'YES',
    MARKETING_VERSION: '1.0.0',
    MTL_FAST_MATH: 'YES',
    SWIFT_VERSION: '5.0',
  }

  const projectDebugSettings = {
    ...projectCommonSettings,
    DEBUG_INFORMATION_FORMAT: 'dwarf',
    ENABLE_TESTABILITY: 'YES',
    GCC_DYNAMIC_NO_PIC: 'NO',
    GCC_OPTIMIZATION_LEVEL: '0',
    GCC_PREPROCESSOR_DEFINITIONS: ['DEBUG=1', '$(inherited)'],
    MTL_ENABLE_DEBUG_INFO: 'INCLUDE_SOURCE',
    ONLY_ACTIVE_ARCH: 'YES',
    SWIFT_ACTIVE_COMPILATION_CONDITIONS: 'DEBUG',
    SWIFT_OPTIMIZATION_LEVEL: '-Onone',
  }

  const projectReleaseSettings = {
    ...projectCommonSettings,
    DEBUG_INFORMATION_FORMAT: 'dwarf-with-dsym',
    ENABLE_NS_ASSERTIONS: 'NO',
    MTL_ENABLE_DEBUG_INFO: 'NO',
    SWIFT_COMPILATION_MODE: 'wholemodule',
    SWIFT_OPTIMIZATION_LEVEL: '-O',
    VALIDATE_PRODUCT: 'YES',
  }

  // Build settings do target macOS
  const macTargetSettings = {
    ASSETCATALOG_COMPILER_APPICON_NAME: 'AppIcon',
    CODE_SIGN_ENTITLEMENTS: 'macOS/JogoIdiomasMac.entitlements',
    CODE_SIGN_STYLE: 'Automatic',
    COMBINE_HIDPI_IMAGES: 'YES',
    ENABLE_HARDENED_RUNTIME: 'YES',
    GENERATE_INFOPLIST_FILE: 'NO',
    INFOPLIST_FILE: 'macOS/Info.plist',
    LD_RUNPATH_SEARCH_PATHS: ['$(inherited)', '@executable_path/../Frameworks'],
    MACOSX_DEPLOYMENT_TARGET: '13.0',
    PRODUCT_BUNDLE_IDENTIFIER: '$(BUNDLE_ID_PREFIX).macos',
    PRODUCT_NAME: '$(TARGET_NAME)',
    SDKROOT: 'macosx',
    SUPPORTED_PLATFORMS: 'macosx',
    SUPPORTS_MACCATALYST: 'NO',
  }

  // Build settings do target iOS
  const iosTargetSettings = {
    ASSETCATALOG_COMPILER_APPICON_NAME: 'AppIcon',
    CODE_SIGN_ENTITLEMENTS: 'iOS/JogoIdiomasIOS.entitlements',
    CODE_SIGN_STYLE: 'Automatic',
    GENERATE_INFOPLIST_FILE: 'NO',
    INFOPLIST_FILE: 'iOS/Info.plist',
    IPHONEOS_DEPLOYMENT_TARGET: '16.0',
    LD_RUNPATH_SEARCH_PATHS: ['$(inherited)', '@executable_path/Frameworks'],
    PRODUCT_BUNDLE_IDENTIFIER: '$(BUNDLE_ID_PREFIX).ios',
    PRODUCT_NAME: '$(TARGET_NAME)',
    SDKROOT: 'iphoneos',
    SUPPORTED_PLATFORMS: 'iphoneos iphonesimulator',
    SUPPORTS_MAC_DESIGNED_FOR_IPHONE_IPAD: 'NO',
    TARGETED_DEVICE_FAMILY: '1',
  }

  const pbxproj = `// !$*UTF8*$!
{
\tarchiveVersion = 1;
\tclasses = {
\t};
\tobjectVersion = 56;
\tobjects = {

/* Begin PBXBuildFile section */
${buildFileEntries.map((e) => e.line).join('\n')}
/* End PBXBuildFile section */

/* Begin PBXFileReference section */
${fileRefEntries.map((e) => e.line).join('\n')}
/* End PBXFileReference section */

/* Begin PBXFrameworksBuildPhase section */
\t\t${macFrameworksPhaseId} /* Frameworks (macOS) */ = {
\t\t\tisa = PBXFrameworksBuildPhase;
\t\t\tbuildActionMask = 2147483647;
\t\t\tfiles = (
\t\t\t);
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t};
\t\t${iosFrameworksPhaseId} /* Frameworks (iOS) */ = {
\t\t\tisa = PBXFrameworksBuildPhase;
\t\t\tbuildActionMask = 2147483647;
\t\t\tfiles = (
\t\t\t);
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t};
/* End PBXFrameworksBuildPhase section */

/* Begin PBXGroup section */
\t\t${mainGroupId} = {
\t\t\tisa = PBXGroup;
\t\t\tchildren = (
\t\t\t\t${sharedGroupId} /* Shared */,
\t\t\t\t${macGroupId} /* macOS */,
\t\t\t\t${iosGroupId} /* iOS */,
\t\t\t\t${assetsFileId} /* Assets.xcassets */,
\t\t\t\t${baseXcconfigId} /* Base.xcconfig */,
\t\t\t\t${localExampleXcconfigId} /* Local.xcconfig.example */,
\t\t\t\t${productsGroupId} /* Products */,
\t\t\t);
\t\t\tsourceTree = "<group>";
\t\t};
\t\t${sharedGroupId} /* Shared */ = {
\t\t\tisa = PBXGroup;
\t\t\tchildren = (
${swiftFiles.map((f) => `\t\t\t\t${f.fileRefId} /* ${f.nome} */,`).join('\n')}
\t\t\t);
\t\t\tpath = Shared;
\t\t\tsourceTree = "<group>";
\t\t};
\t\t${macGroupId} /* macOS */ = {
\t\t\tisa = PBXGroup;
\t\t\tchildren = (
\t\t\t\t${macInfoPlistId} /* macOS/Info.plist */,
\t\t\t\t${macEntitlementsId} /* macOS/JogoIdiomasMac.entitlements */,
\t\t\t);
\t\t\tpath = macOS;
\t\t\tsourceTree = "<group>";
\t\t};
\t\t${iosGroupId} /* iOS */ = {
\t\t\tisa = PBXGroup;
\t\t\tchildren = (
\t\t\t\t${iosInfoPlistId} /* iOS/Info.plist */,
\t\t\t\t${iosEntitlementsId} /* iOS/JogoIdiomasIOS.entitlements */,
\t\t\t);
\t\t\tpath = iOS;
\t\t\tsourceTree = "<group>";
\t\t};
\t\t${productsGroupId} /* Products */ = {
\t\t\tisa = PBXGroup;
\t\t\tchildren = (
\t\t\t\t${macProductId} /* JogoIdiomasMac.app */,
\t\t\t\t${iosProductId} /* JogoIdiomasIOS.app */,
\t\t\t);
\t\t\tname = Products;
\t\t\tsourceTree = "<group>";
\t\t};
/* End PBXGroup section */

/* Begin PBXNativeTarget section */
\t\t${macTargetId} /* JogoIdiomasMac */ = {
\t\t\tisa = PBXNativeTarget;
\t\t\tbuildConfigurationList = ${macConfigListId} /* Build configuration list for PBXNativeTarget "JogoIdiomasMac" */;
\t\t\tbuildPhases = (
\t\t\t\t${macSourcesPhaseId} /* Sources */,
\t\t\t\t${macFrameworksPhaseId} /* Frameworks */,
\t\t\t\t${macResourcesPhaseId} /* Resources */,
\t\t\t\t${macWebBundlePhaseId} /* Copiar WebBundle (macOS) */,
\t\t\t);
\t\t\tbuildRules = (
\t\t\t);
\t\t\tdependencies = (
\t\t\t);
\t\t\tname = JogoIdiomasMac;
\t\t\tproductName = JogoIdiomasMac;
\t\t\tproductReference = ${macProductId} /* JogoIdiomasMac.app */;
\t\t\tproductType = "com.apple.product-type.application";
\t\t};
\t\t${iosTargetId} /* JogoIdiomasIOS */ = {
\t\t\tisa = PBXNativeTarget;
\t\t\tbuildConfigurationList = ${iosConfigListId} /* Build configuration list for PBXNativeTarget "JogoIdiomasIOS" */;
\t\t\tbuildPhases = (
\t\t\t\t${iosSourcesPhaseId} /* Sources */,
\t\t\t\t${iosFrameworksPhaseId} /* Frameworks */,
\t\t\t\t${iosResourcesPhaseId} /* Resources */,
\t\t\t\t${iosWebBundlePhaseId} /* Copiar WebBundle (iOS) */,
\t\t\t);
\t\t\tbuildRules = (
\t\t\t);
\t\t\tdependencies = (
\t\t\t);
\t\t\tname = JogoIdiomasIOS;
\t\t\tproductName = JogoIdiomasIOS;
\t\t\tproductReference = ${iosProductId} /* JogoIdiomasIOS.app */;
\t\t\tproductType = "com.apple.product-type.application";
\t\t};
/* End PBXNativeTarget section */

/* Begin PBXProject section */
\t\t${projectId} /* Project object */ = {
\t\t\tisa = PBXProject;
\t\t\tattributes = {
\t\t\t\tBuildIndependentTargetsInParallel = 1;
\t\t\t\tLastSwiftUpdateCheck = 1600;
\t\t\t\tLastUpgradeCheck = 1600;
\t\t\t\tTargetAttributes = {
\t\t\t\t\t${macTargetId} = {
\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;
\t\t\t\t\t\tProvisioningStyle = Automatic;
\t\t\t\t\t};
\t\t\t\t\t${iosTargetId} = {
\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;
\t\t\t\t\t\tProvisioningStyle = Automatic;
\t\t\t\t\t};
\t\t\t\t};
\t\t\t};
\t\t\tbuildConfigurationList = ${projectConfigListId} /* Build configuration list for PBXProject "JogoIdiomas" */;
\t\t\tcompatibilityVersion = "Xcode 14.0";
\t\t\tdevelopmentRegion = "pt-BR";
\t\t\thasScannedForEncodings = 0;
\t\t\tknownRegions = (
\t\t\t\t"pt-BR",
\t\t\t\tBase,
\t\t\t);
\t\t\tmainGroup = ${mainGroupId};
\t\t\tproductRefGroup = ${productsGroupId} /* Products */;
\t\t\tprojectDirPath = "";
\t\t\tprojectRoot = "";
\t\t\ttargets = (
\t\t\t\t${macTargetId} /* JogoIdiomasMac */,
\t\t\t\t${iosTargetId} /* JogoIdiomasIOS */,
\t\t\t);
\t\t};
/* End PBXProject section */

/* Begin PBXResourcesBuildPhase section */
\t\t${macResourcesPhaseId} /* Resources (macOS) */ = {
\t\t\tisa = PBXResourcesBuildPhase;
\t\t\tbuildActionMask = 2147483647;
\t\t\tfiles = (
\t\t\t\t${macAssetsBuildId} /* Assets.xcassets in Resources */,
\t\t\t);
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t};
\t\t${iosResourcesPhaseId} /* Resources (iOS) */ = {
\t\t\tisa = PBXResourcesBuildPhase;
\t\t\tbuildActionMask = 2147483647;
\t\t\tfiles = (
\t\t\t\t${iosAssetsBuildId} /* Assets.xcassets in Resources */,
\t\t\t);
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t};
/* End PBXResourcesBuildPhase section */

/* Begin PBXShellScriptBuildPhase section */
\t\t${macWebBundlePhaseId} /* Copiar WebBundle (macOS) */ = {
\t\t\tisa = PBXShellScriptBuildPhase;
\t\t\talwaysOutOfDate = 1;
\t\t\tbuildActionMask = 2147483647;
\t\t\tfiles = (
\t\t\t);
\t\t\tinputFileListPaths = (
\t\t\t);
\t\t\tinputPaths = (
\t\t\t);
\t\t\tname = "Copiar WebBundle (macOS)";
\t\t\toutputFileListPaths = (
\t\t\t);
\t\t\toutputPaths = (
\t\t\t);
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t\tshellPath = /bin/sh;
\t\t\tshellScript = ${pbxStr(scriptCopiarWebBundle('macos'))};
\t\t};
\t\t${iosWebBundlePhaseId} /* Copiar WebBundle (iOS) */ = {
\t\t\tisa = PBXShellScriptBuildPhase;
\t\t\talwaysOutOfDate = 1;
\t\t\tbuildActionMask = 2147483647;
\t\t\tfiles = (
\t\t\t);
\t\t\tinputFileListPaths = (
\t\t\t);
\t\t\tinputPaths = (
\t\t\t);
\t\t\tname = "Copiar WebBundle (iOS)";
\t\t\toutputFileListPaths = (
\t\t\t);
\t\t\toutputPaths = (
\t\t\t);
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t\tshellPath = /bin/sh;
\t\t\tshellScript = ${pbxStr(scriptCopiarWebBundle('ios'))};
\t\t};
/* End PBXShellScriptBuildPhase section */

/* Begin PBXSourcesBuildPhase section */
\t\t${macSourcesPhaseId} /* Sources (macOS) */ = {
\t\t\tisa = PBXSourcesBuildPhase;
\t\t\tbuildActionMask = 2147483647;
\t\t\tfiles = (
${swiftFiles.map((f) => `\t\t\t\t${f.macBuildFileId} /* ${f.nome} in Sources */,`).join('\n')}
\t\t\t);
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t};
\t\t${iosSourcesPhaseId} /* Sources (iOS) */ = {
\t\t\tisa = PBXSourcesBuildPhase;
\t\t\tbuildActionMask = 2147483647;
\t\t\tfiles = (
${swiftFiles.map((f) => `\t\t\t\t${f.iosBuildFileId} /* ${f.nome} in Sources */,`).join('\n')}
\t\t\t);
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t};
/* End PBXSourcesBuildPhase section */

/* Begin XCBuildConfiguration section */
\t\t${projectDebugId} /* Debug */ = {
\t\t\tisa = XCBuildConfiguration;
\t\t\tbaseConfigurationReference = ${baseXcconfigId} /* Base.xcconfig */;
\t\t\tbuildSettings = {
${formatarBuildSettings(projectDebugSettings)}
\t\t\t};
\t\t\tname = Debug;
\t\t};
\t\t${projectReleaseId} /* Release */ = {
\t\t\tisa = XCBuildConfiguration;
\t\t\tbaseConfigurationReference = ${baseXcconfigId} /* Base.xcconfig */;
\t\t\tbuildSettings = {
${formatarBuildSettings(projectReleaseSettings)}
\t\t\t};
\t\t\tname = Release;
\t\t};
\t\t${macDebugId} /* Debug */ = {
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {
${formatarBuildSettings(macTargetSettings)}
\t\t\t};
\t\t\tname = Debug;
\t\t};
\t\t${macReleaseId} /* Release */ = {
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {
${formatarBuildSettings(macTargetSettings)}
\t\t\t};
\t\t\tname = Release;
\t\t};
\t\t${iosDebugId} /* Debug */ = {
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {
${formatarBuildSettings(iosTargetSettings)}
\t\t\t};
\t\t\tname = Debug;
\t\t};
\t\t${iosReleaseId} /* Release */ = {
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {
${formatarBuildSettings(iosTargetSettings)}
\t\t\t};
\t\t\tname = Release;
\t\t};
/* End XCBuildConfiguration section */

/* Begin XCConfigurationList section */
\t\t${projectConfigListId} /* Build configuration list for PBXProject "JogoIdiomas" */ = {
\t\t\tisa = XCConfigurationList;
\t\t\tbuildConfigurations = (
\t\t\t\t${projectDebugId} /* Debug */,
\t\t\t\t${projectReleaseId} /* Release */,
\t\t\t);
\t\t\tdefaultConfigurationIsVisible = 0;
\t\t\tdefaultConfigurationName = Release;
\t\t};
\t\t${macConfigListId} /* Build configuration list for PBXNativeTarget "JogoIdiomasMac" */ = {
\t\t\tisa = XCConfigurationList;
\t\t\tbuildConfigurations = (
\t\t\t\t${macDebugId} /* Debug */,
\t\t\t\t${macReleaseId} /* Release */,
\t\t\t);
\t\t\tdefaultConfigurationIsVisible = 0;
\t\t\tdefaultConfigurationName = Release;
\t\t};
\t\t${iosConfigListId} /* Build configuration list for PBXNativeTarget "JogoIdiomasIOS" */ = {
\t\t\tisa = XCConfigurationList;
\t\t\tbuildConfigurations = (
\t\t\t\t${iosDebugId} /* Debug */,
\t\t\t\t${iosReleaseId} /* Release */,
\t\t\t);
\t\t\tdefaultConfigurationIsVisible = 0;
\t\t\tdefaultConfigurationName = Release;
\t\t};
/* End XCConfigurationList section */
\t};
\trootObject = ${projectId} /* Project object */;
}
`

  return {
    pbxproj,
    ids: {
      projectId,
      macTargetId,
      iosTargetId,
    },
  }
}

export function gerarXcscheme({ targetName, targetId }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Scheme
   LastUpgradeVersion = "1600"
   version = "1.7">
   <BuildAction
      parallelizeBuildables = "YES"
      buildImplicitDependencies = "YES">
      <BuildActionEntries>
         <BuildActionEntry
            buildForTesting = "YES"
            buildForRunning = "YES"
            buildForProfiling = "YES"
            buildForArchiving = "YES"
            buildForAnalyzing = "YES">
            <BuildableReference
               BuildableIdentifier = "primary"
               BlueprintIdentifier = "${targetId}"
               BuildableName = "${targetName}.app"
               BlueprintName = "${targetName}"
               ReferencedContainer = "container:JogoIdiomas.xcodeproj">
            </BuildableReference>
         </BuildActionEntry>
      </BuildActionEntries>
   </BuildAction>
   <TestAction
      buildConfiguration = "Debug"
      selectedDebuggerIdentifier = "Xcode.DebuggerFoundation.Debugger.LLDB"
      selectedLauncherIdentifier = "Xcode.DebuggerFoundation.Launcher.LLDB"
      shouldUseLaunchSchemeArgsEnv = "YES">
      <Testables>
      </Testables>
   </TestAction>
   <LaunchAction
      buildConfiguration = "Debug"
      selectedDebuggerIdentifier = "Xcode.DebuggerFoundation.Debugger.LLDB"
      selectedLauncherIdentifier = "Xcode.DebuggerFoundation.Launcher.LLDB"
      launchStyle = "0"
      useCustomWorkingDirectory = "NO"
      ignoresPersistentStateOnLaunch = "NO"
      debugDocumentVersioning = "YES"
      debugServiceExtension = "internal"
      allowLocationSimulation = "YES">
      <BuildableProductRunnable
         runnableDebuggingMode = "0">
         <BuildableReference
            BuildableIdentifier = "primary"
            BlueprintIdentifier = "${targetId}"
            BuildableName = "${targetName}.app"
            BlueprintName = "${targetName}"
            ReferencedContainer = "container:JogoIdiomas.xcodeproj">
         </BuildableReference>
      </BuildableProductRunnable>
   </LaunchAction>
   <ProfileAction
      buildConfiguration = "Release"
      shouldUseLaunchSchemeArgsEnv = "YES"
      savedToolIdentifier = ""
      useCustomWorkingDirectory = "NO"
      debugDocumentVersioning = "YES">
      <BuildableProductRunnable
         runnableDebuggingMode = "0">
         <BuildableReference
            BuildableIdentifier = "primary"
            BlueprintIdentifier = "${targetId}"
            BuildableName = "${targetName}.app"
            BlueprintName = "${targetName}"
            ReferencedContainer = "container:JogoIdiomas.xcodeproj">
         </BuildableReference>
      </BuildableProductRunnable>
   </ProfileAction>
   <AnalyzeAction
      buildConfiguration = "Debug">
   </AnalyzeAction>
   <ArchiveAction
      buildConfiguration = "Release"
      revealArchiveInOrganizer = "YES">
   </ArchiveAction>
</Scheme>
`
}

export function gerarWorkspaceData() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Workspace
   version = "1.0">
   <FileRef
      location = "self:">
   </FileRef>
</Workspace>
`
}

// MARK: - Geração determinística de Assets.xcassets e PNGs RGB 24-bit (sem canal alpha)

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    }
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(tipo, dados) {
  const tipoBuf = Buffer.from(tipo, 'ascii')
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32BE(dados.length, 0)
  const crcInput = Buffer.concat([tipoBuf, dados])
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(crcInput), 0)
  return Buffer.concat([lenBuf, tipoBuf, dados, crcBuf])
}

function pontoEmTriangulo(px, py, ax, ay, bx, by, cx, cy) {
  const v0x = cx - ax
  const v0y = cy - ay
  const v1x = bx - ax
  const v1y = by - ay
  const v2x = px - ax
  const v2y = py - ay
  const dot00 = v0x * v0x + v0y * v0y
  const dot01 = v0x * v1x + v0y * v1y
  const dot02 = v0x * v2x + v0y * v2y
  const dot11 = v1x * v1x + v1y * v1y
  const dot12 = v1x * v2x + v1y * v2y
  const invDenom = 1 / (dot00 * dot11 - dot01 * dot01)
  const u = (dot11 * dot02 - dot01 * dot12) * invDenom
  const v = (dot00 * dot12 - dot01 * dot02) * invDenom
  return u >= 0 && v >= 0 && u + v <= 1
}

/**
 * Amostra a cor RGB (0..255) do emblema Wanderbuch / rosa dos ventos do Jogo de Idiomas
 * em coordenadas normalizadas [-1, 1] x [-1, 1]. Totalmente opaco e determinístico.
 */
function amostrarPixelIcone(nx, ny) {
  const r2 = nx * nx + ny * ny
  const r = Math.sqrt(r2)

  // Fundo papel quente (#e8d9c0) com leve luminosidade no centro
  const grad = Math.min(1, r / 1.35)
  let R = 243 * (1 - grad) + 232 * grad
  let G = 234 * (1 - grad) + 217 * grad
  let B = 216 * (1 - grad) + 192 * grad

  // Short-circuit rápido fora do selo e sua sombra
  if (r2 > 0.69) {
    return [R, G, B]
  }

  // Sombra suave sob o selo de viagem
  const dyS = ny - 0.03
  const rSombra = Math.sqrt(nx * nx + dyS * dyS)
  if (rSombra < 0.80 && rSombra > 0.72) {
    const f = 1 - (rSombra - 0.72) / 0.08
    const escurecer = 0.12 * f
    R *= (1 - escurecer)
    G *= (1 - escurecer)
    B *= (1 - escurecer)
  }

  if (r > 0.76) {
    return [R, G, B]
  }

  // Disco principal do selo (terracota #b8432f)
  R = 184; G = 67; B = 47

  // Anel externo creme (#fbf5ea)
  if (r <= 0.70) {
    R = 251; G = 245; B = 234
  }
  // Anel interno fino terracota (#b8432f)
  if (r <= 0.65 && r >= 0.61) {
    R = 184; G = 67; B = 47
  }

  // Marcas cardeais discretas no anel interno
  if (r <= 0.61 && r >= 0.54) {
    const ang = Math.atan2(ny, nx)
    const passo = Math.PI / 4
    const delta = Math.abs(((ang + Math.PI * 2 + passo / 2) % passo) - passo / 2)
    if (delta < 0.035) {
      R = 216; G = 198; B = 168
    }
    return [R, G, B]
  }

  if (r2 > 0.29) {
    return [R, G, B]
  }

  // 4 pontas diagonais secundárias da rosa dos ventos (dourado #d9a441 e areia escura #b6842c)
  const diag = 0.36
  const baseDiag = 0.10
  const diags = [
    [diag, -diag],
    [diag, diag],
    [-diag, diag],
    [-diag, -diag],
  ]
  for (const [tx, ty] of diags) {
    const px1 = -ty * (baseDiag / diag)
    const py1 = tx * (baseDiag / diag)
    if (pontoEmTriangulo(nx, ny, 0, 0, tx, ty, px1, py1)) {
      R = 217; G = 164; B = 65
    } else if (pontoEmTriangulo(nx, ny, 0, 0, tx, ty, -px1, -py1)) {
      R = 176; G = 128; B = 44
    }
  }

  // 4 pontas cardeais principais (terracota #b8432f + tinta #2b2420)
  const card = 0.53
  const baseCard = 0.135
  const cardeais = [
    [0, -card, baseCard, 0, -baseCard, 0], // Norte
    [card, 0, 0, baseCard, 0, -baseCard], // Leste
    [0, card, -baseCard, 0, baseCard, 0], // Sul
    [-card, 0, 0, -baseCard, 0, baseCard], // Oeste
  ]
  for (const [tx, ty, ax, ay, bx, by] of cardeais) {
    if (pontoEmTriangulo(nx, ny, 0, 0, tx, ty, ax, ay)) {
      R = 184; G = 67; B = 47
    } else if (pontoEmTriangulo(nx, ny, 0, 0, tx, ty, bx, by)) {
      R = 43; G = 36; B = 32
    }
  }

  // Centro da bússola (creme + ponto terracota)
  if (r <= 0.11) {
    R = 251; G = 245; B = 234
  }
  if (r <= 0.06) {
    R = 184; G = 67; B = 47
  }

  return [R, G, B]
}

/**
 * Gera buffer PNG 24-bit RGB (colorType=2, sem alpha) de tamanho `size x size`.
 */
export function gerarPngIcone(size) {
  const amostras = size <= 64 ? 4 : size <= 256 ? 2 : 1
  const stride = 1 + size * 3
  const raw = Buffer.alloc(stride * size)

  for (let y = 0; y < size; y++) {
    const rowOffset = y * stride
    raw[rowOffset] = 0 // filtro None
    for (let x = 0; x < size; x++) {
      let accR = 0
      let accG = 0
      let accB = 0
      for (let sy = 0; sy < amostras; sy++) {
        const ny = ((y + (sy + 0.5) / amostras) / size) * 2 - 1
        for (let sx = 0; sx < amostras; sx++) {
          const nx = ((x + (sx + 0.5) / amostras) / size) * 2 - 1
          const [r, g, b] = amostrarPixelIcone(nx, ny)
          accR += r
          accG += g
          accB += b
        }
      }
      const n = amostras * amostras
      const px = rowOffset + 1 + x * 3
      raw[px] = Math.round(accR / n)
      raw[px + 1] = Math.round(accG / n)
      raw[px + 2] = Math.round(accB / n)
    }
  }

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // color type: Truecolor RGB (sem canal alpha)
  ihdr[10] = 0 // compression
  ihdr[11] = 0 // filter
  ihdr[12] = 0 // interlace

  const idat = deflateSync(raw, { level: 9 })
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

export const ICONE_SLOTS = [
  { filename: 'AppIcon-iOS-1024.png', idiom: 'universal', platform: 'ios', size: '1024x1024', pixels: 1024 },
  { filename: 'AppIcon-mac-16@1x.png', idiom: 'mac', scale: '1x', size: '16x16', pixels: 16 },
  { filename: 'AppIcon-mac-16@2x.png', idiom: 'mac', scale: '2x', size: '16x16', pixels: 32 },
  { filename: 'AppIcon-mac-32@1x.png', idiom: 'mac', scale: '1x', size: '32x32', pixels: 32 },
  { filename: 'AppIcon-mac-32@2x.png', idiom: 'mac', scale: '2x', size: '32x32', pixels: 64 },
  { filename: 'AppIcon-mac-128@1x.png', idiom: 'mac', scale: '1x', size: '128x128', pixels: 128 },
  { filename: 'AppIcon-mac-128@2x.png', idiom: 'mac', scale: '2x', size: '128x128', pixels: 256 },
  { filename: 'AppIcon-mac-256@1x.png', idiom: 'mac', scale: '1x', size: '256x256', pixels: 256 },
  { filename: 'AppIcon-mac-256@2x.png', idiom: 'mac', scale: '2x', size: '256x256', pixels: 512 },
  { filename: 'AppIcon-mac-512@1x.png', idiom: 'mac', scale: '1x', size: '512x512', pixels: 512 },
  { filename: 'AppIcon-mac-512@2x.png', idiom: 'mac', scale: '2x', size: '512x512', pixels: 1024 },
]

export function gerarArquivosAssets() {
  const arquivos = new Map()

  arquivos.set(
    'Assets.xcassets/Contents.json',
    JSON.stringify({ info: { author: 'xcode', version: 1 } }, null, 2) + '\n'
  )

  // Cor papel do jogo: #e8d9c0 -> R=232/255, G=217/255, B=192/255
  arquivos.set(
    'Assets.xcassets/LaunchBackground.colorset/Contents.json',
    JSON.stringify(
      {
        colors: [
          {
            color: {
              'color-space': 'srgb',
              components: {
                alpha: '1.000',
                blue: '0.753',
                green: '0.851',
                red: '0.910',
              },
            },
            idiom: 'universal',
          },
        ],
        info: {
          author: 'xcode',
          version: 1,
        },
      },
      null,
      2
    ) + '\n'
  )

  const images = ICONE_SLOTS.map(({ filename, idiom, platform, scale, size }) => {
    const entrada = { filename, idiom }
    if (platform) entrada.platform = platform
    if (scale) entrada.scale = scale
    entrada.size = size
    return entrada
  })

  arquivos.set(
    'Assets.xcassets/AppIcon.appiconset/Contents.json',
    JSON.stringify({ images, info: { author: 'xcode', version: 1 } }, null, 2) + '\n'
  )

  // Cache por tamanho em pixels para não recomputar 32/256/512/1024 duas vezes.
  const cachePng = new Map()
  for (const slot of ICONE_SLOTS) {
    if (!cachePng.has(slot.pixels)) {
      cachePng.set(slot.pixels, gerarPngIcone(slot.pixels))
    }
    arquivos.set(
      `Assets.xcassets/AppIcon.appiconset/${slot.filename}`,
      cachePng.get(slot.pixels)
    )
  }

  return arquivos
}

/**
 * Gera o mapa completo de arquivos (relativos a `apple/`) do projeto Xcode e Assets.xcassets.
 */
export function gerarProjetoCompleto() {
  const { pbxproj, ids } = gerarPbxproj()
  const arquivos = new Map()

  arquivos.set('JogoIdiomas.xcodeproj/project.pbxproj', pbxproj)
  arquivos.set('JogoIdiomas.xcodeproj/project.xcworkspace/contents.xcworkspacedata', gerarWorkspaceData())
  arquivos.set(
    'JogoIdiomas.xcodeproj/xcshareddata/xcschemes/JogoIdiomasMac.xcscheme',
    gerarXcscheme({ targetName: 'JogoIdiomasMac', targetId: ids.macTargetId })
  )
  arquivos.set(
    'JogoIdiomas.xcodeproj/xcshareddata/xcschemes/JogoIdiomasIOS.xcscheme',
    gerarXcscheme({ targetName: 'JogoIdiomasIOS', targetId: ids.iosTargetId })
  )

  for (const [rel, conteudo] of gerarArquivosAssets()) {
    arquivos.set(rel, conteudo)
  }

  return { arquivos, ids }
}

/**
 * Conteúdo de um PNG sem a compressão: assinatura, todos os chunks menos o IDAT e os pixels inflados.
 * O deflate devolve bytes diferentes conforme o zlib do Node (Mac x servidor) para a mesma imagem.
 * Lança se o arquivo não for uma sequência exata de chunks com CRC válido.
 */
function conteudoPng(buf) {
  const partes = [buf.subarray(0, 8)]
  const idat = []
  for (let p = 8; p < buf.length; ) {
    const tamanho = buf.readUInt32BE(p)
    const corpo = buf.subarray(p + 4, p + 8 + tamanho) // tipo + dados
    if (buf.readUInt32BE(p + 8 + tamanho) !== crc32(corpo)) throw new Error('CRC de chunk inválido')
    if (corpo.toString('latin1', 0, 4) === 'IDAT') idat.push(corpo.subarray(4))
    else partes.push(corpo)
    p += 12 + tamanho
  }
  return Buffer.concat([...partes, inflateSync(Buffer.concat(idat))])
}

function mesmoConteudo(rel, atual, esperado) {
  if (atual.equals(esperado)) return true
  if (!rel.endsWith('.png')) return false
  try {
    return conteudoPng(atual).equals(conteudoPng(esperado))
  } catch {
    return false // o arquivo no disco não é um PNG íntegro
  }
}

export function executarGeracao({ baseDir = APPLE_DIR, apenasChecar = false } = {}) {
  const { arquivos } = gerarProjetoCompleto()
  const divergentes = []

  for (const [rel, conteudo] of arquivos) {
    const destino = join(baseDir, rel)
    const esperado = Buffer.isBuffer(conteudo) ? conteudo : Buffer.from(conteudo, 'utf8')
    const atual = existsSync(destino) ? readFileSync(destino) : null

    if (atual && mesmoConteudo(rel, atual, esperado)) continue

    if (apenasChecar) {
      divergentes.push(rel)
    } else {
      mkdirSync(dirname(destino), { recursive: true })
      writeFileSync(destino, esperado)
      divergentes.push(rel)
    }
  }

  return { total: arquivos.size, alterados: divergentes }
}

// Execução direta via CLI
const ehExecucaoDireta = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (ehExecucaoDireta) {
  const apenasChecar = process.argv.includes('--checar')
  const { total, alterados } = executarGeracao({ apenasChecar })

  if (apenasChecar) {
    if (alterados.length > 0) {
      console.error(`ERRO: ${alterados.length} arquivo(s) do projeto Xcode estão desatualizados:`)
      for (const rel of alterados) console.error(`  - apple/${rel}`)
      console.error('Rode: node scripts/gerar-xcodeproj.mjs')
      process.exit(1)
    }
    console.log(`OK: projeto Xcode e assets sincronizados (${total} arquivos verificados).`)
  } else {
    console.log(`Projeto Xcode gerado com sucesso em apple/JogoIdiomas.xcodeproj (${total} arquivos; ${alterados.length} gravados).`)
  }
}
