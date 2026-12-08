# #654 — Evidência integrada pós-merge com `main`

Código validado: merge de `mission/654` (`78baa3b`, t1 + t2 + t3 + revisão #685) com `main` (`0dae788`, conta no aparelho `src/ui/conta.ts`, Caderno "Meu progresso" `src/ui/progresso.ts`, voz de nativo via servidor `src/ui/voz-npc.ts` e fichas derivadas). Ambiente Linux, sem Xcode, Swift/WebKit ou identidade autorizada Apple.

## Gates e empacotamento (pós-merge)

Saída 0 para verificação completa, build e empacotamento:

- `npm run check` — **228 arquivos de teste, 3.651 testes passed, 1 skipped** (teste do Swift real que depende de macOS/WebKit); `tsc -p .`, `peso`, `curriculo`, `lista-alvo` A1/A2, `VALIDAÇÃO DE ENTREGA: PASS` e `escala`.
- `npm run build` — cliente `/jogo/` e servidor (`dist-server/conversa.mjs`).
- `node scripts/gerar-xcodeproj.mjs --checar` — 18 arquivos sincronizados.
- `bash -n apple/instalar-mac-iphone.sh && ./apple/instalar-mac-iphone.sh --ajuda` — OK.
- `npm run apple:pacote -- --evidencias docs/evidencias/issue-654` — OK nos dois bundles.

| Bundle web | Arquivos (sem o manifesto Apple gerado) | Bytes | Obrigatórios | Voz real | Referências externas obrigatórias |
| --- | ---: | ---: | ---: | ---: | ---: |
| macOS desktop (`dist`) | 220 | 156.500.795 | 152 | 6 | 0 |
| iPhone leve (fallback) | 220 | 156.500.795 | 152 | 6 | 0 |

Cinco cidades no conteúdo (Freiburg, Strasbourg, Kyoto, Cairo, Xi'an), arquivos locais, 6.425 registros no manifesto de voz e 6 MP3 pré-gravados com bytes e SHA-256 verificados. SHA-256 do inventário de ambos os bundles: `ddd883997a17f9cbbceb84cae26147ba3b6b313289a077d93ec58586d16945c7`. O pacote real da #653 ainda não está nesta branch: iOS registra `pacoteLeve653.consumido=false` e origem `fallback-dist-perfil-leve-aguardando-653`. Fixtures validam consumo de diretório/lista parcial da #653 sem recompressão; não se alega redução do peso neste fallback.

[Manifesto macOS resumido](bundle-macos-resumo.json) · [Manifesto iOS resumido](bundle-ios-resumo.json) · [Relatório de artefatos](relatorio-artefatos.json).

## Execução funcional offline

- Pós-merge: [validacao-offline-merge.json](validacao-offline-merge.json) (SHA `ddd883997a17f9cbbceb84cae26147ba3b6b313289a077d93ec58586d16945c7`)
- Linha de base pré-merge (#685, ambos os perfis OK): [validacao-offline.json](validacao-offline.json) · [Log da #685](../issue-685/validacao-offline.txt)

Ambiente: Chromium headless em Linux, ANGLE/SwiftShader (WebGL por software), uma página ativa por vez, sem captura de tela. Host HTTP de loopback + arquivo de espelho v1 simulado, bloqueio da rede externa do jogo; 503 da API simulada, não WebKit/URLSession. Durações não são benchmark Apple.

| Prova | iPhone 13 leve (pós-merge) | macOS desktop (revisão #685 pré-merge / limitação no container pós-merge) |
| --- | --- | --- |
| Status | **OK**, 331,5 s (pós-merge) | Pré-merge (#685): **OK**, 922,3 s · Pós-merge neste container: OOM do cgroup de 3 GiB aos ~32 s (`oom_kill`; SwiftShader 2,76 GB + processo do agente 331 MB > 3,00 GiB) |
| Runtime t1 integrado, `appInfo` real, shim pré-merge | `true` / `true` / `false` | Pré-merge: `true` / `true` / `false` (merge não alterou `render/gpu.ts` nem boot desktop; coberto por `src/render/gpu.test.ts` e `src/ui/dados-locais.test.ts`) |
| Abertura inicial Freiburg | `pronto`, A1 após seleção | Pré-merge: `pronto`, A1 após seleção |
| Perfil leve efetivo | `true` | Pré-merge: `false` |
| Movimento verificado | 0,51 m por toque | Pré-merge: 1,45 m por teclado |
| Fala `hug-zjgggl.mp3` | carregou + `playing`; HTTP 206 (0–1023/51.034 bytes) | Pré-merge: carregou + `playing`; HTTP 206 (0–1023/51.034 bytes) |
| Progresso | `de:die Brezel` salva; flag `item:Brezel` | Pré-merge: `de:die Brezel` salva; flag `item:Brezel` |
| Conversa local | 9× 503 na sessão (11× no ciclo total) e resposta local | Pré-merge: 6× 503 e resposta local |
| Persistência | 8 chaves no envelope v1 em disco (`freiburg-memoria-v1`, `conversa`, `camadas`, `carimbosVistos`, `estiloAndar`, `fila`, `conta`, `livro:de`) | Pré-merge: 5 chaves (antes de `conta.ts`) |
| Viagem | Freiburg → Strasbourg; cidade salva no espelho | Pré-merge: Freiburg → Strasbourg; cidade salva no espelho |
| Reabertura A (mesmo contexto) | Strasbourg/A1/vocabulário preservados | Pré-merge: Strasbourg/A1/vocabulário preservados |
| Reabertura B (novo contexto sem `localStorage`) | 8 chaves hidratadas: 7 auxiliares (`camadas`, `carimbosVistos`, `conta`, `conversa`, `estiloAndar`, `fila`, `livro:de`) idênticas; cidade/vocab/flag mantidos | Pré-merge: 5 chaves hidratadas e mantidas |
| Requisições locais | 191 | Pré-merge: 187 |
| Externas / `pageErrors` / `consoleErrors` inesperados / `assets404` | 0 / 0 / 0 / 0 | Pré-merge: 0 / 0 / 0 / 0 |

## Artefatos acessíveis e passo local

- Versionados: [projeto Xcode](../../../apple/JogoIdiomas.xcodeproj), [fontes](../../../apple/Shared), [instalador](../../../apple/instalar-mac-iphone.sh) e [guia Apple](../../../apple/README.md).
- Gerados no workspace: `dist-apple/macos/web/` e `dist-apple/ios/web/`, espelhados em `apple/WebBundles/{macos,ios}/`. Não enviados como downloads; ambos são bundles web, não binários nativos. Reprodução pelo instalador, ou `npm run apple:pacote` depois da build.
- **Nenhum Mach-O macOS, IPA ou app iPhone assinado gerado neste Linux.** `macos.appGerado=false`; `ios.buildAssinadaVerificada=false`; `ios.buildAssinadaInstalavel=false`. Sem simulador sendo classificado como dispositivo.
- Único passo no MacBook com Xcode/Node 24: `./apple/instalar-mac-iphone.sh`. Mac ad hoc local; iPhone físico com identidade e Personal Team, senão abre projeto no Xcode para selecionar equipe, dispositivo e Run. Assinatura e provisionamento não versionados.

## O que ficou por plataforma

| Item | Linux nesta revisão | MacBook / iPhone reais |
| --- | --- | --- |
| Auditoria das chaves locais (8 fixas + `livro:<lang>`), migração, modo bot, SHA, HTTP simulado | Testado deterministicamente | Reproduzir nos dispositivos |
| Xcode PBX, entitlements, plists, ícones, gerador | Conferido estruturalmente, sem visualização de imagem | Compilar com Xcode/`actool` |
| Range 206/416, cancelamento e escrita nativa | Código auditado e regressões Swift atualizadas; suíte real pulada por ambiente | Executar `npx vitest run scripts/apple-projeto.test.ts` no Mac |
| Primeira abertura offline, movimento, fala, save, viagem e atualização | E2E `iphone-13-leve` pós-merge OK + `macos-desktop` pré-merge (#685) OK, não WKWebView | Executar em modo avião antes da primeira abertura; validar controles, áudio físico, persistência após fechar e instalar nova build por cima |
| Mach-O, ad hoc Mac, Personal Team e instalação iPhone | Não gerados/não testados | Executar instalador local, conferir relatório e execução do produto |
| FPS Apple, notch/safe-area, foco e toque | Não julgados visualmente | Dono confirma em aparelho físico |

Dados locais: `freiburg-memoria-v1`, `jogo-idiomas:conversa`, `jogo-idiomas:camadas`, `jogo-idiomas:carimbosVistos`, `jogo-idiomas:estiloAndar`, `jogo-idiomas:conversa-continua`, `jogo-idiomas:fila`, `jogo-idiomas:conta` e `jogo-idiomas:livro:<lang>`; a marca `jogo-idiomas:dadosLocais:marca` é metadado, não progresso. O espelho real é `Application Support/<bundleId>/dados-locais-v1.json` no container de cada app. Ver caminhos completos, garantias e ressalvas no [README](../../../apple/README.md).
