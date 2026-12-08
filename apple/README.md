# Jogo Idiomas — Versões pessoais offline para macOS e iPhone

Empacotamento pessoal em `WKWebView` (sem App Store e sem chaves privadas no repositório) que reutiliza o jogo Three.js atual com **100% dos assets locais empacotados** para jogar com a rede desligada:

- **macOS (`JogoIdiomasMac`)**: perfil **desktop** completo (`dist-apple/macos/web/` → `apple/WebBundles/macos/`).
- **iPhone (`JogoIdiomasIOS`)**: perfil **leve** (`dist-apple/ios/web/` → `apple/WebBundles/ios/`), consumindo o build/lista de arquivos da **#653** quando disponível (sem duplicar pipeline de assets nem criar outra tela de loading) ou usando fallback explícito sobre `dist/` mantendo `perfil: 'leve'`.

---

## 1. Artefatos gerados

| Artefato | Caminho | Status no ambiente Linux (CI/container) | Status no MacBook do Caio |
| --- | --- | --- | --- |
| Bundle web macOS (desktop) | `dist-apple/macos/web/` (`apple/WebBundles/macos/`) | Gerado e auditado (220 arquivos, 0 URLs externas) | Gerado automaticamente pelo passo único |
| Bundle web iPhone (leve) | `dist-apple/ios/web/` (`apple/WebBundles/ios/`) | Gerado e auditado (consome `#653` ou fallback explícito) | Gerado automaticamente pelo passo único |
| Relatório honesto de artefatos | `dist-apple/relatorio-artefatos.json` | Gerado (`macos.appGerado=false`, `ios.buildAssinadaInstalavel=false`) | Atualizado após build local |
| Projeto Xcode reproduzível | `apple/JogoIdiomas.xcodeproj` | Mantido no repositório (parte `t2` / `#658`) | Compila `JogoIdiomasMac` e `JogoIdiomasIOS` |
| Passo único local | `apple/instalar-mac-iphone.sh` | Pronto no repositório | Compila `.app` macOS e instala no iPhone |
| `JogoIdiomas.app` (macOS) | `dist-apple/macos/JogoIdiomas.app` | **Não gerado** (requer macOS + Xcode) | Gerado pelo passo único local |
| Build assinada iPhone (`iphoneos`) | Instalada direto no aparelho | **Não gerada** (requer macOS + identidade Apple + iPhone) | Compilada e instalada se houver `--team` + iPhone conectado, ou via Xcode ▶ |

> **Honestidade sobre iOS:** nenhuma build de simulador (`iphonesimulator`) nem `.ipa` sem assinatura é gerada ou classificada como instalável no iPhone.

---

## 2. Único passo local no MacBook (Mac + iPhone)

No terminal do MacBook (com Xcode instalado e, se quiser instalar no iPhone na mesma hora, o iPhone conectado por cabo/desbloqueado):

```bash
./apple/instalar-mac-iphone.sh
```

Opções úteis:

```bash
# Passando seu Team ID pessoal (salva localmente em apple/Local.xcconfig, fora do git):
./apple/instalar-mac-iphone.sh --team SEU_TEAM_ID

# Apontando explicitamente para o pacote leve gerado pela #653 (diretório ou manifesto JSON):
./apple/instalar-mac-iphone.sh --pacote-leve dist-leve

# Apenas macOS ou apenas iPhone:
./apple/instalar-mac-iphone.sh --so-mac
./apple/instalar-mac-iphone.sh --so-ios
```

O que o script faz automaticamente:
1. Verifica macOS + Xcode e garante `apple/JogoIdiomas.xcodeproj`.
2. Roda `npm run apple:pacote` (gera e audita `macos` desktop e `ios` leve, sincronizando `apple/WebBundles/`).
3. Compila **`dist-apple/macos/JogoIdiomas.app`** (pronto para abrir com `open dist-apple/macos/JogoIdiomas.app` ou copiar para `~/Applications/`).
4. Para o iPhone: se detectar `DEVELOPMENT_TEAM` + identidade válida no Keychain + iPhone físico conectado (`xcrun devicectl`), compila assinado (`-sdk iphoneos`), valida com `codesign --verify` e instala direto no iPhone. Caso contrário, abre `apple/JogoIdiomas.xcodeproj` direto no Xcode pronto para selecionar `JogoIdiomasIOS` + seu iPhone e clicar em **Run (▶)**.

---

## 3. Dados locais e preservação entre sessões e atualizações

O jogo grava todo o progresso do jogador em **5 chaves locais**:

1. `freiburg-memoria-v1` — progresso principal, herói, cidade atual, nível CEFR, vocabulário salvo, perfil pedagógico, diário, encomendas, descobertas, interiores e relógio.
2. `jogo-idiomas:conversa` — histórico e registro pedagógico da conversa livre.
3. `jogo-idiomas:camadas` — preferência de exibição das camadas (original / romanização / tradução).
4. `jogo-idiomas:carimbosVistos` — carimbos já vistos no caderno por cidade.
5. `jogo-idiomas:estiloAndar` — estilo de caminhada escolhido pelo jogador.

Onde os dados ficam protegidos fora do cache temporário do WebKit:
- **macOS:** `~/Library/Application Support/JogoIdiomas/dados-locais-v1.json`
- **iPhone:** `<Container do app>/Library/Application Support/JogoIdiomas/dados-locais-v1.json`

**Como sobrevive a sessões e atualizações:**
- Durante o jogo, qualquer gravação nas 5 chaves é espelhada via bridge nativo (`window.webkit.messageHandlers.jogoDadosLocais`) para `dados-locais-v1.json` em `Application Support`.
- Entre sessões normais, o WebKit mantém `localStorage` intacto e o arquivo em `Application Support` acompanha.
- Se uma atualização do app ou limpeza de cache zerar o armazenamento do WebKit, o app nativo lê `dados-locais-v1.json` do `Application Support` e injeta `window.__JOGO_DADOS_INICIAIS__` antes do boot — reidratando cidade, nível, vocabulário e progresso sem perda.

---

## 4. Offline completo vs recursos de nuvem opcionais

- **100% offline incluído no bundle:** 5 cidades disponíveis (`freiburg`, `strasbourg`, `kyoto`, `cairo`, `xian`), todos os modelos `.glb` (prédios, personagens, interiores e animações `anim/*.glb`), texturas de chão/água/mosaicos, fontes nativas do sistema Apple (zero fontes remotas), dados e listas-alvo A1/A2 e os 6 áudios pré-gravados reais de Freiburg + `voz/manifest.json`.
- **Conversa livre / nuvem opcional:** sem rede, chamadas a `/jogo/api/*` retornam `503 {"erro":"offline"}` imediatamente e a conversa livre cai para o **motor local** sem travar abertura, save local ou exploração. Quando houver rede configurada separadamente, a conversa em nuvem/sincronização pode operar de forma independente.

---

## 5. Integração com o pacote leve da #653

O empacotador (`scripts/empacotar-apple.mjs`) **não** otimiza/recomprime GLBs nem cria nova tela de loading. Para o target `ios`, ele aceita:
- `--pacote-leve <dir-ou-manifesto>` ou variável `PACOTE_LEVE_653`;
- auto-detecção padrão em `dist-leve/manifest.json`, `dist-leve/arquivos.json`, `dist-leve/`, `dist/pacote-leve.json`, `dist/leve/`.

Suporta tanto build completo quanto sobreposição parcial por lista JSON, registrando a origem exata de cada arquivo em `apple-bundle-manifest.json`. Enquanto a `#653` não estiver mesclada no branch, usa fallback explícito sobre `dist/` mantendo `perfil: 'leve'` (`origemPacoteLeve: "fallback-dist-perfil-leve-aguardando-653"`).

---

## 6. O que foi testado aqui vs o que exige validação física na Apple

| Verificação | Testado aqui (Linux) | Requer MacBook / iPhone físico |
| --- | --- | --- |
| Empacotamento macOS desktop + iOS leve + consumo de fixtures `#653` + fallback | **Sim** (`scripts/empacotar-apple.test.ts` + `npm run apple:pacote`) | Reexecutar no Mac se apontar para novo `dist-leve` |
| Auditoria offline 100% dos assets (`.glb`, animações, interiores, texturas, `.mp3`, 0 URLs externas) | **Sim** (auditoria obrigatória no empacotador) | — |
| Classificação honesta de artefatos/assinatura (nunca simulador ou IPA não assinado) | **Sim** (testes unitários + `relatorio-artefatos.json`) | Confirmar saída real no MacBook com Xcode |
| Fluxo E2E offline em desktop (1280×720) e iPhone 13 (390×664, toque): Freiburg → andar → áudio `hug-zjgggl.mp3` (Range 206) → vocabulário + conversa livre offline (`503` → local) → Strasbourg → reabertura sessão (A) e pós-atualização via `dados-locais-v1.json` (B) | **Sim** (`npm run apple:validar`, Playwright Chromium headless com rede bloqueada e WebGL por software) | Validar no `WKWebView`/Metal real do MacBook e iPhone |
| Compilação `xcodebuild` de `JogoIdiomas.app` (macOS) | **Não** (ambiente Linux sem Xcode) | **Sim** — rodar `./apple/instalar-mac-iphone.sh` |
| Assinatura pessoal (`DEVELOPMENT_TEAM`) e instalação no iPhone físico | **Não** (sem macOS nem identidade Apple) | **Sim** — conectar iPhone e rodar `./apple/instalar-mac-iphone.sh` |
| Sensação de jogo, FPS em GPU Apple Silicon, áudio real em alto-falante/fones e toque físico | **Não** (julgamento humano no aparelho real) | **Sim** — abrir em modo avião no MacBook e no iPhone |
