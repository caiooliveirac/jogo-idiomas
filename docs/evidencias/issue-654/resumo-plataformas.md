# Resumo por plataforma — Empacotamento Apple offline (Missão #654 / Parte t3 #659)

Gerado em ambiente Linux descartável (sem macOS, Xcode ou identidade Apple) a partir de:
- `npm run build`
- `npm run apple:pacote -- --evidencias docs/evidencias/issue-654`
- `npm run apple:validar -- --json docs/evidencias/issue-654/validacao-offline.json`

## 1. Resumo dos bundles auditados

| Perfil | Origem do conteúdo | Arquivos | Tamanho | Cidades | Modelos / Animações / Interiores | Texturas | Fontes remotas | Áudios pré-gravados | Auditoria offline |
| --- | --- | ---: | ---: | ---: | --- | ---: | ---: | ---: | --- |
| **macOS (`desktop`)** | `desktop-dist` (`dist/`) | 220 | 149,13 MB (156.375.924 B) | 5 (`freiburg`, `strasbourg`, `kyoto`, `cairo`, `xian`) | 95 / 8 / 29 | 14 | 0 (sistema Apple nativo) | 6 MP3 + `manifest.json` (6.425 clipes catalogados) | **OK** (152 obrigatórios, 0 ausentes, 0 URLs externas) |
| **iPhone (`leve`)** | `fallback-dist-perfil-leve-aguardando-653` (sem pipeline duplicado; pronto para `--pacote-leve` / `PACOTE_LEVE_653` / auto-detecção da `#653`) | 220 | 149,13 MB (156.375.924 B) | 5 (`freiburg`, `strasbourg`, `kyoto`, `cairo`, `xian`) | 95 / 8 / 29 | 14 | 0 (sistema Apple nativo) | 6 MP3 + `manifest.json` (6.425 clipes catalogados) | **OK** (152 obrigatórios, 0 ausentes, 0 URLs externas) |

Manifestos resumidos:
- [`bundle-macos-resumo.json`](bundle-macos-resumo.json)
- [`bundle-ios-resumo.json`](bundle-ios-resumo.json)
- [`relatorio-artefatos.json`](relatorio-artefatos.json)

## 2. Classificação honesta de artefatos nativos e assinatura

| Plataforma | Bundle web offline | Artefato nativo instalável gerado aqui? | Motivo | Passo único local no MacBook |
| --- | --- | --- | --- | --- |
| **macOS** | Gerado e auditado (`dist-apple/macos/web/`, `apple/WebBundles/macos/`) | **Não** (`macos.appGerado = false`) | Ambiente Linux sem macOS/Xcode/identidade Apple | `./apple/instalar-mac-iphone.sh` gera `dist-apple/macos/JogoIdiomas.app` |
| **iPhone (iOS)** | Gerado e auditado (`dist-apple/ios/web/`, `apple/WebBundles/ios/`) | **Não** (`ios.buildAssinadaInstalavel = false`) | Ambiente Linux sem macOS/Xcode/identidade Apple (nunca classifica simulador `iphonesimulator` nem IPA sem assinatura como instalável) | `./apple/instalar-mac-iphone.sh --team <TEAM_ID>` compila assinado (`iphoneos`) e instala no iPhone conectado, ou abre `apple/JogoIdiomas.xcodeproj` no Xcode |

> Nota sobre execução paralela na missão `#654`: nesta branch isolada (`t3` / `#659`), o runtime web de `t1` (`#657`) e o projeto Xcode `apple/JogoIdiomas.xcodeproj` de `t2` (`#658`) ainda correm em paralelo antes da integração em `mission/654`. Portanto, `relatorio-artefatos.json` registra honestamente `projetoXcode.presente = false` aqui e `validacao-offline.json` registra `runtimeT1Integrado = false` (ativando a camada de emulação do host `WKUserScript` no Playwright até o merge de `t1`). Após a integração de `t1 + t2 + t3` em `mission/654`, reexecutar `npm run apple:pacote` e `npm run apple:validar -- --exigir-t1` validará diretamente o runtime integrado de `t1` e o projeto Xcode de `t2`.

## 3. Validação E2E offline (Playwright headless, rede bloqueada, zero capturas de tela)

Fonte completa: [`validacao-offline.json`](validacao-offline.json). Executado em Chromium headless com **WebGL por software (SwiftShader CPU)** no container Linux (tempos abaixo refletem renderização por software sem GPU dedicada; não representam FPS em Apple Silicon).

| Etapa validada com rede desligada | macOS desktop (`800×700`, `perfilLeve: false`) | iPhone 13 leve (`390×664`, `perfilLeve: true`) |
| --- | --- | --- |
| 1. Abertura limpa em Freiburg (`transitionState === 'pronto'`) | **OK** (68,7 s em SwiftShader) | **OK** (42,1 s em SwiftShader) |
| 2. Tela inicial → A1 e andar em Freiburg | **OK** (teclado WASD, deslocamento `1,45 m`) | **OK** (toque no chão, deslocamento `0,51 m`) |
| 3. `voz/manifest.json` + fala pré-gravada `hug-zjgggl.mp3` + `Range` 206 | **OK** (HTTP 200 manifesto, HTTP 206 `51034 B` + probe `1024 B`, `loaded=true`, `played=true`, 0 erros) | **OK** (HTTP 200 manifesto, HTTP 206 `51034 B` + probe `1024 B`, `loaded=true`, `played=true`, 0 erros) |
| 4. Salvar vocabulário (`de:die Brezel`) + escolha (`item:Brezel`) + conversa livre offline (`503` → motor local) + `dados-locais-v1.json` | **OK** (`6× HTTP 503` em `/jogo/api/*`, fallback local não bloqueante, 2 chaves persistidas em disco) | **OK** (`6× HTTP 503` em `/jogo/api/*`, fallback local não bloqueante, 2 chaves persistidas em disco) |
| 5. Troca de cidade offline (`freiburg` → `strasbourg`) | **OK** (`hero.city === 'strasbourg'` no `localStorage` e em disco) | **OK** (`hero.city === 'strasbourg'` no `localStorage` e em disco) |
| 6A. Reabertura normal de sessão (nova página, sem `?cidade=`) | **OK** (reabriu em `strasbourg`, `A1`, vocabulário preservado) | **OK** (reabriu em `strasbourg`, `A1`, vocabulário preservado) |
| 6B. Simulação de atualização (`localStorage` limpo, hidratação via `dados-locais-v1.json`) | **OK** (`strasbourg`, `A1`, `de:die Brezel`, `item:Brezel` e `jogo-idiomas:conversa` restaurados) | **OK** (`strasbourg`, `A1`, `de:die Brezel`, `item:Brezel` e `jogo-idiomas:conversa` restaurados) |
| Erros / Requisições externas / Assets 404 | `0 pageErrors` · `0 consoleErrors` · `0 externas` · `0 404` | `0 pageErrors` · `0 consoleErrors` · `0 externas` · `0 404` |

## 4. O que só o Caio valida no MacBook e no iPhone físicos

- Rodar `./apple/instalar-mac-iphone.sh` no MacBook para compilar `dist-apple/macos/JogoIdiomas.app` e assinar/instalar `JogoIdiomasIOS` no iPhone físico.
- Abrir ambos em **modo avião** no MacBook e no iPhone reais e conferir fluidez em GPU Apple Silicon, resposta ao toque/trackpad, reprodução do áudio nos alto-falantes e sobrevivência do save após fechar/reinstalar uma nova build.
