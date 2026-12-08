# #654 — Evidência final integrada (t4 / #685)

Código auditado: 4df454f (t1 + t2 + t3 + correções #685). Ambiente Linux, sem Xcode, Swift/WebKit ou identidade autorizada Apple. Esta evidência substitui a validação de pré-integração t3: **os dois perfis executaram o runtime real t1, sem shim**.

## Gates e empacotamento

Saída 0 para os quatro comandos de aceite:

- npm run check — 213 arquivos de teste, 3.505 testes passed, 1 skipped (teste do Swift real que depende de macOS/WebKit); tsc, peso, currículo, listas-alvo, validação de entrega PASS e escala.
- npm run build — cliente /jogo/ e servidor.
- npm run apple:pacote -- --evidencias docs/evidencias/issue-654.
- PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers npm run apple:validar -- --json docs/evidencias/issue-654/validacao-offline.json.

Gerador Xcode --checar: 18 arquivos sincronizados. Sintaxe e ajuda do instalador: OK. [Logs da #685](../issue-685/).

| Bundle web | Arquivos (sem o manifesto Apple gerado) | Bytes | Obrigatórios | Voz real | Referências externas obrigatórias |
| --- | ---: | ---: | ---: | ---: | ---: |
| macOS desktop (dist) | 220 | 156.381.612 | 152 | 6 | 0 |
| iPhone leve (fallback) | 220 | 156.381.612 | 152 | 6 | 0 |

Cinco cidades no conteúdo (Freiburg, Strasbourg, Kyoto, Cairo, Xi'an), arquivos locais, 6.425 registros no manifesto de voz e 6 MP3 pré-gravados com bytes e SHA-256 verificados. SHA-256 do inventário de ambos os bundles: d8bbb5c519d6c8a7592de262cfd86cdc4263d54f971ba3ed87f293de32e95e96. O E2E registra esse mesmo hash. O pacote real da #653 não estava na branch: iOS registra pacoteLeve653.consumido=false e origem fallback-dist-perfil-leve-aguardando-653. Fixtures validam consumo de diretório/lista parcial da #653 sem recompressão; não se alega redução do peso neste fallback.

[Manifesto macOS resumido](bundle-macos-resumo.json) · [Manifesto iOS resumido](bundle-ios-resumo.json) · [Relatório de artefatos](relatorio-artefatos.json).

## Execução funcional offline

[JSON completo](validacao-offline.json) · [Log da execução](../issue-685/validacao-offline.txt).

Ambiente: Chromium headless em Linux, ANGLE/SwiftShader (WebGL por software), uma página ativa por vez, sem captura de tela. Host HTTP de loopback + arquivo de espelho v1 simulado, bloqueio da rede externa do jogo; 503 da API simulada, não WebKit/URLSession. Eventos DOM de teclado/toque exercitam os listeners reais em renderização por software. O cenário posiciona o personagem próximo à Frau Hug para tornar determinístico o encontro e usa a função de viagem do jogo; não é teste de ergonomia/gesto físico. O áudio entrou em playing e carregou, não se avaliou som audível. Durações não são benchmark Apple.

| Prova | macOS desktop (viewport 800×700) | iPhone 13 leve (emulação Chromium) |
| --- | --- | --- |
| Status final | **OK**, 922,3 s | **OK**, 519,1 s |
| Runtime t1 integrado, appInfo real, shim pré-merge | true / true / false | true / true / false |
| Abertura inicial Freiburg | pronto, A1 após seleção | pronto, A1 após seleção |
| Perfil leve efetivo | false | true |
| Movimento verificado | 1,45 m por teclado | 0,51 m por toque |
| Fala hug-zjgggl.mp3 | carregou + playing; HTTP 206 (0–1023/51.034 bytes) | carregou + playing; HTTP 206 (0–1023/51.034 bytes) |
| Progresso | die Brezel salva; flag item:Brezel | die Brezel salva; flag item:Brezel |
| Conversa local | 6× 503 e resposta local | 6× 503 e resposta local |
| Persistência | 5 chaves no envelope v1 em disco | 5 chaves no envelope v1 em disco |
| Viagem | Freiburg → Strasbourg; cidade salva no espelho | Freiburg → Strasbourg; cidade salva no espelho |
| Reabertura A (mesmo contexto) | Strasbourg/A1/vocabulário preservados | Strasbourg/A1/vocabulário preservados |
| Reabertura B (novo contexto sem localStorage) | 5 chaves hidratadas: conversa, camadas, carimbos e estilo idênticos; cidade/vocab/flag mantidos | 5 chaves hidratadas: conversa, camadas, carimbos e estilo idênticos; cidade/vocab/flag mantidos |
| Requisições locais | 187 | 187 |
| Externas / pageErrors / consoleErrors inesperados / assets404 | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |

## Artefatos acessíveis e passo local

- Versionados: [projeto Xcode](../../../apple/JogoIdiomas.xcodeproj), [fontes](../../../apple/Shared), [instalador](../../../apple/instalar-mac-iphone.sh) e [guia Apple](../../../apple/README.md).
- Gerados no workspace: dist-apple/macos/web/ e dist-apple/ios/web/, espelhados em apple/WebBundles/{macos,ios}/. Não enviados como downloads; ambos são bundles web, não binários nativos. Reprodução pelo instalador, ou npm run apple:pacote depois da build.
- **Nenhum Mach-O macOS, IPA ou app iPhone assinado gerado neste Linux.** macos.appGerado=false; ios.buildAssinadaVerificada=false; ios.buildAssinadaInstalavel=false. Sem simulator sendo classificado como dispositivo.
- Único passo no MacBook com Xcode/Node 24: `./apple/instalar-mac-iphone.sh`. Mac ad hoc local; iPhone físico com identidade e Personal Team, senão abre projeto no Xcode para selecionar equipe, dispositivo e Run. Assinatura e provisionamento não versionados.

## O que ficou por plataforma

| Item | Linux nesta revisão | MacBook / iPhone reais |
| --- | --- | --- |
| Auditoria de 5 chaves, migração, modo bot, SHA, HTTP simulado | Testado deterministicamente | Reproduzir nos dispositivos |
| Xcode PBX, entitlements, plists, ícones, gerador | Conferido estruturalmente, sem visualização de imagem | Compilar com Xcode/actool |
| Range 206/416, cancelamento e escrita nativa | Código auditado e regressões Swift adicionadas; suíte real pulada por ambiente | Executar npx vitest run scripts/apple-projeto.test.ts no Mac |
| Primeira abertura offline, movimento, fala, save, viagem e atualização | E2E dos dois perfis acima, não WKWebView | Executar em modo avião antes da primeira abertura; validar controles, áudio físico, persistência após fechar e instalar nova build por cima |
| Mach-O, ad hoc Mac, Personal Team e instalação iPhone | Não gerados/não testados | Executar instalador local, conferir relatório e execução do produto |
| FPS Apple, notch/safe-area, foco e toque | Não julgados visualmente | Dono confirma em aparelho físico |

Dados locais: freiburg-memoria-v1, jogo-idiomas:conversa, jogo-idiomas:camadas, jogo-idiomas:carimbosVistos, jogo-idiomas:estiloAndar; a marca de última escrita não é progresso. O espelho real é Application Support/<bundleId>/dados-locais-v1.json no container de cada app. Ver caminhos completos, garantias e ressalvas no [README](../../../apple/README.md).
