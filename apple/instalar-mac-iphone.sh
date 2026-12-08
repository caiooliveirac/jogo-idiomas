#!/usr/bin/env bash
# Passo único local no MacBook do Caio para empacotar, compilar e instalar
# o Jogo Idiomas no macOS (perfil desktop) e no iPhone (perfil leve / #653).
#
# Regras:
# - Nunca gera nem classifica build de simulador (iphonesimulator) ou IPA sem assinatura como instalável no iPhone.
# - Nunca grava chaves privadas no repositório (apple/Local.xcconfig fica fora do git).
#
# Uso:
#   ./apple/instalar-mac-iphone.sh [--team <TEAM_ID>] [--pacote-leve <dir-ou-manifesto>] [--so-mac | --so-ios]
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

TEAM_ID="${DEVELOPMENT_TEAM:-}"
PACOTE_LEVE="${PACOTE_LEVE_653:-}"
FAZER_MAC=1
FAZER_IOS=1

mostrar_ajuda() {
  cat <<'EOF'
Uso: ./apple/instalar-mac-iphone.sh [opções]

Opções:
  --team <TEAM_ID>          Apple Development Team ID para assinatura pessoal no iPhone (ex.: ABCDE12345)
  --pacote-leve <caminho>   Diretório ou manifesto JSON do pacote leve da #653 para o iPhone
  --so-mac                  Empacota e compila somente o app macOS (dist-apple/macos/JogoIdiomas.app)
  --so-ios                  Empacota e prepara/instala somente o app iPhone (JogoIdiomasIOS)
  -h, --help, --ajuda       Mostra esta ajuda
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --team)
      TEAM_ID="${2:-}"
      shift 2
      ;;
    --pacote-leve)
      PACOTE_LEVE="${2:-}"
      shift 2
      ;;
    --so-mac)
      FAZER_IOS=0
      shift
      ;;
    --so-ios)
      FAZER_MAC=0
      shift
      ;;
    -h|--help|--ajuda)
      mostrar_ajuda
      exit 0
      ;;
    *)
      echo "Opção desconhecida: $1" >&2
      mostrar_ajuda >&2
      exit 1
      ;;
  esac
done

if [[ "$FAZER_MAC" -eq 0 && "$FAZER_IOS" -eq 0 ]]; then
  echo "Erro: não combine --so-mac com --so-ios." >&2
  exit 1
fi

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "Erro: este script compila/instala apps Apple e precisa ser executado no macOS (detectado: $(uname -s))." >&2
  echo "No Linux, rode 'npm run apple:pacote' e 'npm run apple:validar' para gerar e validar os bundles web offline." >&2
  exit 1
fi

if ! command -v xcodebuild >/dev/null 2>&1; then
  echo "Erro: xcodebuild não encontrado. Instale o Xcode na App Store e rode 'sudo xcode-select -s /Applications/Xcode.app/Contents/Developer'." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Erro: Node.js e npm são obrigatórios para empacotar os bundles web." >&2
  exit 1
fi

echo "==> Xcode detectado: $(xcodebuild -version | head -n 1)"

# Lê DEVELOPMENT_TEAM de apple/Local.xcconfig se não veio por flag nem env.
LOCAL_XCCONFIG="$REPO_ROOT/apple/Local.xcconfig"
if [[ -z "$TEAM_ID" && -f "$LOCAL_XCCONFIG" ]]; then
  TEAM_ID="$(sed -nE 's/^[[:space:]]*DEVELOPMENT_TEAM[[:space:]]*=[[:space:]]*([A-Z0-9]+)[[:space:]]*$/\1/p' "$LOCAL_XCCONFIG" | head -n 1)"
fi

if [[ -n "$TEAM_ID" && ! "$TEAM_ID" =~ ^[A-Z0-9]{10}$ ]]; then
  echo "Erro: Team ID deve ter 10 caracteres alfanuméricos maiúsculos." >&2
  exit 1
fi
# Preserve configurações locais existentes. Flags de assinatura valem só para este build.
if [[ -n "$TEAM_ID" && ! -f "$LOCAL_XCCONFIG" ]]; then
  printf 'DEVELOPMENT_TEAM = %s\n' "$TEAM_ID" > "$LOCAL_XCCONFIG"
fi
if [[ ! -d node_modules ]]; then
  npm ci
fi

# 1) Garante projeto Xcode reproduzível (gerado pela parte t2 / #658)
XCODEPROJ="$REPO_ROOT/apple/JogoIdiomas.xcodeproj"
if [[ ! -f "$XCODEPROJ/project.pbxproj" ]]; then
  echo "==> Gerando projeto Xcode (npm run apple:xcodeproj)..."
  npm run apple:xcodeproj
fi
if [[ ! -f "$XCODEPROJ/project.pbxproj" ]]; then
  echo "Erro: apple/JogoIdiomas.xcodeproj não encontrado." >&2
  exit 1
fi

# 2) Empacota e audita os bundles offline macOS (desktop) e iPhone (leve / #653)
PACOTE_ARGS=(--build)
if [[ -n "$PACOTE_LEVE" ]]; then
  PACOTE_ARGS+=(--pacote-leve "$PACOTE_LEVE")
fi
echo "==> Gerando e auditando bundles offline Apple (npm run apple:pacote)..."
npm run apple:pacote -- "${PACOTE_ARGS[@]}"

DERIVED_DATA="$REPO_ROOT/apple/build/DerivedData"
mkdir -p "$DERIVED_DATA" "$REPO_ROOT/dist-apple/macos"

# 3) Compilação macOS (dist-apple/macos/JogoIdiomas.app)
if [[ "$FAZER_MAC" -eq 1 ]]; then
  echo "==> Compilando JogoIdiomasMac (macOS perfil desktop)..."
  MAC_SIGN_ARGS=(CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM= CODE_SIGN_IDENTITY="-" CODE_SIGNING_REQUIRED=NO)

  xcodebuild \
    -project "$XCODEPROJ" \
    -scheme JogoIdiomasMac \
    -sdk macosx \
    -configuration Release \
    -derivedDataPath "$DERIVED_DATA" \
    "${MAC_SIGN_ARGS[@]}" \
    build

  BUILT_MAC_APP="$DERIVED_DATA/Build/Products/Release/JogoIdiomasMac.app"
  if [[ -z "$BUILT_MAC_APP" || ! -d "$BUILT_MAC_APP" ]]; then
    echo "Erro: compilação macOS concluiu sem produzir .app em $DERIVED_DATA/Build/Products/Release." >&2
    exit 1
  fi

  DEST_MAC_APP="$REPO_ROOT/dist-apple/macos/JogoIdiomas.app"
  rm -rf "$DEST_MAC_APP"
  cp -R "$BUILT_MAC_APP" "$DEST_MAC_APP"
  node scripts/empacotar-apple.mjs --relatorio-local
  node -e 'const r = require("./dist-apple/relatorio-artefatos.json"); if (!r.macos.appGerado || !r.macos.instalavelNoMac) process.exit(1)'
  echo ""
  echo "macOS pronto: $DEST_MAC_APP"
  echo "  Abrir agora:            open \"$DEST_MAC_APP\""
  echo "  Copiar para Aplicações: cp -R \"$DEST_MAC_APP\" ~/Applications/"
fi

# 4) Compilação e instalação no iPhone físico (somente build iphoneos assinada; nunca simulador/não assinada)
if [[ "$FAZER_IOS" -eq 1 ]]; then
  echo ""
  echo "==> Verificando assinatura pessoal e iPhone conectado (JogoIdiomasIOS)..."
  IDENTIDADES="$(security find-identity -v -p codesigning 2>/dev/null | grep -E 'Apple Development|iPhone Developer' || true)"
  IPHONE_ID=""
  if xcrun devicectl list devices >/dev/null 2>&1; then
    # Extrai o UUID/identificador do primeiro iPhone físico conectado (exclui simuladores).
    IPHONE_ID="$(xcrun devicectl list devices 2>/dev/null \
      | grep -i 'iPhone' \
      | grep -vi 'simulator' \
      | grep -Eo '[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}' \
      | head -n 1 || true)"
  fi

  if [[ -n "$TEAM_ID" && -n "$IDENTIDADES" && -n "$IPHONE_ID" ]]; then
    echo "==> iPhone físico detectado ($IPHONE_ID) e identidade válida encontrada. Compilando build iphoneos assinada..."
    xcodebuild \
      -project "$XCODEPROJ" \
      -scheme JogoIdiomasIOS \
      -sdk iphoneos \
      -configuration Release \
      -derivedDataPath "$DERIVED_DATA" \
      DEVELOPMENT_TEAM="$TEAM_ID" \
      CODE_SIGN_STYLE=Automatic \
      -allowProvisioningUpdates \
      build

    BUILT_IOS_APP="$DERIVED_DATA/Build/Products/Release-iphoneos/JogoIdiomasIOS.app"
    if [[ -z "$BUILT_IOS_APP" || ! -d "$BUILT_IOS_APP" ]]; then
      echo "Erro: compilação iphoneos não gerou .app em $DERIVED_DATA/Build/Products/Release-iphoneos." >&2
      exit 1
    fi

    echo "==> Conferindo assinatura da build iOS (codesign --verify)..."
    codesign --verify --deep --strict "$BUILT_IOS_APP"

    DEST_IOS_APP="$REPO_ROOT/dist-apple/ios/JogoIdiomas.app"
    rm -rf "$DEST_IOS_APP"
    cp -R "$BUILT_IOS_APP" "$DEST_IOS_APP"
    node scripts/empacotar-apple.mjs --relatorio-local
    node -e 'const r = require("./dist-apple/relatorio-artefatos.json"); if (!r.ios.buildAssinadaVerificada) process.exit(1)'
    echo "==> Instalando no iPhone conectado ($IPHONE_ID)..."
    xcrun devicectl device install app --device "$IPHONE_ID" "$DEST_IOS_APP"
    node scripts/empacotar-apple.mjs --relatorio-local --instalado-ios
    echo ""
    echo "iPhone instalado com build assinada (iphoneos)!"
    echo "Na primeira abertura com assinatura pessoal, autorize em: Ajustes → Geral → Gestão de VPN e Dispositivo."
  else
    echo ""
    echo "Build iOS assinada NÃO foi compilada automaticamente:"
    [[ -z "$TEAM_ID" ]] && echo "  - Falta DEVELOPMENT_TEAM (passe --team <TEAM_ID> ou configure no Xcode)."
    [[ -z "$IDENTIDADES" ]] && echo "  - Nenhuma identidade Apple Development encontrada no Keychain."
    [[ -z "$IPHONE_ID" ]] && echo "  - Nenhum iPhone físico conectado/desbloqueado detectado via devicectl."
    echo "  (Nenhuma build de simulador nem IPA sem assinatura foi classificada como instalável.)"
    echo ""
    echo "==> Abrindo apple/JogoIdiomas.xcodeproj no Xcode para instalar direto no seu iPhone..."
    echo "    1. Selecione o scheme 'JogoIdiomasIOS' e o seu iPhone conectado na barra superior."
    echo "    2. Em Signing & Capabilities, escolha seu Apple ID / Personal Team."
    echo "    3. Clique em Run (▶) para compilar assinado e instalar no iPhone."
    open "$XCODEPROJ"
  fi
fi
