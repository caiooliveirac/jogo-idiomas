# Evidências — Issue #658 (App nativo Apple macOS + iOS offline e projeto Xcode)

Data: 2026-12-07 · Branch: `agente/658-criar-app-nativo-apple-macos-e-ios-com-w`

## 1. Projeto Xcode gerado deterministicamente

Comando executado:

```bash
node scripts/gerar-xcodeproj.mjs && node scripts/gerar-xcodeproj.mjs --checar
```

Resultado:
- `18` arquivos gerados deterministicamente (byte-a-byte estáveis entre execuções):
  - `apple/JogoIdiomas.xcodeproj/project.pbxproj` (`objectVersion = 56`, `compatibilityVersion = "Xcode 14.0"`)
  - `apple/JogoIdiomas.xcodeproj/project.xcworkspace/contents.xcworkspacedata`
  - `apple/JogoIdiomas.xcodeproj/xcshareddata/xcschemes/JogoIdiomasMac.xcscheme`
  - `apple/JogoIdiomas.xcodeproj/xcshareddata/xcschemes/JogoIdiomasIOS.xcscheme`
  - `apple/Assets.xcassets/Contents.json`
  - `apple/Assets.xcassets/LaunchBackground.colorset/Contents.json` (`#e8d9c0`)
  - `apple/Assets.xcassets/AppIcon.appiconset/Contents.json` + 11 PNGs RGB 24-bit sem canal alpha (`16×16` a `1024×1024`, ~180 KB no total)
- UUIDs determinísticos dos objetos principais:
  - `PBXProject`: `D5EF3D99D258F29F6224575C`
  - Target `JogoIdiomasMac`: `D103B172C7335AAED3EC860E` (`SDKROOT = macosx`, `MACOSX_DEPLOYMENT_TARGET = 13.0`, `CODE_SIGN_STYLE = Automatic`)
  - Target `JogoIdiomasIOS`: `77037E9ABF2FD354363C4A29` (`SDKROOT = iphoneos`, `IPHONEOS_DEPLOYMENT_TARGET = 16.0`, `TARGETED_DEVICE_FAMILY = 1`, `CODE_SIGN_STYLE = Automatic`)

## 2. Validação de XML (plists, entitlements e schemes) e PNGs

Validação independente via `python3` (`plistlib` + `xml.etree.ElementTree`) e `file`:

```text
PLIST OK: apple/iOS/Info.plist -> keys: 19
PLIST OK: apple/iOS/JogoIdiomasIOS.entitlements -> keys: 0
PLIST OK: apple/macOS/Info.plist -> keys: 17
PLIST OK: apple/macOS/JogoIdiomasMac.entitlements -> keys: 3
XML OK: apple/JogoIdiomas.xcodeproj/project.xcworkspace/contents.xcworkspacedata
XML OK: apple/JogoIdiomas.xcodeproj/xcshareddata/xcschemes/JogoIdiomasIOS.xcscheme
XML OK: apple/JogoIdiomas.xcodeproj/xcshareddata/xcschemes/JogoIdiomasMac.xcscheme
```

Todos os 11 PNGs em `apple/Assets.xcassets/AppIcon.appiconset/` foram validados como `PNG image data, ..., 8-bit/color RGB, non-interlaced` (sem canal alpha, exigido no AppIcon iOS).

## 3. Verificação completa do repositório (`npm run check && npm run build`)

```text
Command exited with code 0.
 ✓ scripts/apple-projeto.test.ts (12 tests) 2494ms
 Test Files  209 passed (209)
      Tests  3452 passed (3452)
   Duration  371.81s
peso fixo por sessão: 7253 B ≈ 2072 tokens (sem contrato sob demanda)
=== VALIDAÇÃO DE ENTREGA: PASS ===
✓ built in 1.54s (cliente Vite)
✓ built in 209ms (servidor conversa)
```

## 4. Checksums SHA-256 dos artefatos principais

```text
0cdf772f4f47988af92235ee20d03b7fb75387eaab1762f2c63131b02db54d98  apple/JogoIdiomas.xcodeproj/project.pbxproj
ce5abd21533b5427a08081965aae44bc7d0f65754cd2b999e2539a1bb31499e8  apple/Shared/GameSchemeHandler.swift
124d058a550985440b155a2eb9ae0f982e15a647fec26b7c0c15b93c6259cf08  apple/Shared/GameStorageBridge.swift
b5609591d761634acb38837f7abbca10a691d1c0cd9da615f5d48477bd7f0ed0  apple/Shared/GameWebView.swift
5ea85eca046404e4a852cda2f7b49548628244eb4f1ad90f6b93172b33f439f2  apple/Shared/JogoIdiomasApp.swift
5178f838298ff0d6a1a5cb23a67cba3ecb5dbd02915451897f605fa651b2856f  apple/macOS/Info.plist
a1e0677a98729e33e26410ed17ec3ddd2f071bb5cab2c7ac41dec5379816e8f2  apple/macOS/JogoIdiomasMac.entitlements
8b9448cd25490c421ee8f96a18fe197eb2136befe75bae14ddd1a192b887692d  apple/iOS/Info.plist
97704a8960b4facceef54397a08fb5d0a456247c3627359215aa2a27df22656c  apple/iOS/JogoIdiomasIOS.entitlements
5923a4d10744a7b231f8f473a939ba5650c60400afbf03f27772687a0196bbe6  apple/Base.xcconfig
297ce24cf0eee544a8c19d9b976e3ab3d06859fa88361d95d704ed69491  apple/Local.xcconfig.example
```
