# Jogo de Idiomas — apps pessoais offline (macOS e iPhone)

O projeto `JogoIdiomas.xcodeproj` embute o mesmo jogo web Three.js em um WKWebView, com origem estável `jogo-idiomas://app/jogo/`. Não há servidor local TCP no app, distribuição comercial, envio à App Store nem chaves/certificados de assinatura no repositório.

## 1. Artefatos e reprodução

| Artefato | Caminho | O que existe |
| --- | --- | --- |
| Projeto e fontes Swift | [JogoIdiomas.xcodeproj](JogoIdiomas.xcodeproj), [Shared](Shared), [gerador](../scripts/gerar-xcodeproj.mjs) | Versionados; dois targets e schemes compartilhados |
| Instalador local | [instalar-mac-iphone.sh](instalar-mac-iphone.sh) | Versionado |
| Bundle web desktop | `dist-apple/macos/web/`, copiado para `apple/WebBundles/macos/` | Gerado pelo empacotador; não é um .app |
| Bundle web leve | `dist-apple/ios/web/`, copiado para `apple/WebBundles/ios/` | Gerado pelo empacotador; não é um .ipa nem app de iPhone |
| Inventário e proveniência | `apple-bundle-manifest.json` de cada bundle, `dist-apple/relatorio-artefatos.json` | Gerados com bytes, SHA-256, origem e auditoria; [resumos versionados](../docs/evidencias/issue-654/) |
| App macOS compilado | `dist-apple/macos/JogoIdiomas.app` | **Não gerado em Linux**; requer Xcode no Mac |
| App assinado para iPhone | `dist-apple/ios/JogoIdiomas.app` | **Não gerado em Linux**; requer Xcode + assinatura pessoal/provisionamento |

Os bundles gerados são locais, ignorados pelo Git; não há binários duplicados no PR nem link de download publicado pelo container. Os fontes e o comando abaixo são a forma acessível de reproduzir os artefatos desta revisão. O relatório só reconhece produto nativo com binário Mach-O da plataforma correta e manifesto do bundle atual. Para iOS, distinguir assinatura verificada (`buildAssinadaVerificada`) da instalação confirmada em aparelho físico (`buildAssinadaInstalavel`, depois do sucesso de `devicectl`). Um simulador, IPA sem assinatura ou diretório sem executável nunca é prova de instalação.

## 2. Único passo local de instalação

No MacBook, com Xcode instalado/selecionado (macOS 13+ como alvo, iOS 16+), Node 24 e npm. Para iPhone, conectar, desbloquear, confiar no Mac e habilitar Modo de Desenvolvedor conforme o Xcode orientar. No checkout deste repositório:

```bash
./apple/instalar-mac-iphone.sh
```

O script instala dependências se faltarem, recompila o jogo atual e audita os dois bundles. Compila `JogoIdiomasMac.app` com assinatura local ad hoc e copia para `dist-apple/macos/JogoIdiomas.app`; abrir o app ali ou movê-lo para Aplicações. Se houver Team ID, identidade de desenvolvimento e um iPhone detectado, compila **JogoIdiomasIOS** para `iphoneos`, verifica produto/assinatura e instala com `devicectl`. Caso faltem esses pré-requisitos, abre o projeto no Xcode: selecionar scheme **JogoIdiomasIOS**, o iPhone físico, Apple ID / **Personal Team** e Run (▶). Não cria nem apresenta uma build de simulador como instalável.

```bash
# O Team ID só fica local (não substitui Local.xcconfig existente):
./apple/instalar-mac-iphone.sh --team SEU_TEAM_ID
# Usar um pacote leve produzido pela #653 fora de dist/ (que a build web recria):
./apple/instalar-mac-iphone.sh --pacote-leve dist-leve
./apple/instalar-mac-iphone.sh --so-mac
./apple/instalar-mac-iphone.sh --so-ios
```

O relatório local é atualizado após a cópia do produto e após a instalação bem-sucedida. O entitlement de iOS é um dicionário vazio, sem capabilities pagas; o Mac usa sandbox, acesso à rede como cliente e microfone. O Team e o provisionamento de desenvolvimento ficam na máquina do dono. Assinatura pessoal gratuita tem validade limitada; ao renovar/atualizar, manter **o mesmo Team e Bundle ID** e instalar por cima, sem apagar o app. O projeto não promete que um perfil será emitido sem autenticação/registro do aparelho no Xcode.

## 3. Dados locais e atualização

As chaves oficiais de dados do jogador (e os livros locais por idioma):

| Chave | Conteúdo |
| --- | --- |
| `freiburg-memoria-v1` | Progresso, herói, cidade, nível, vocabulário, diário, encomendas, descobertas, interiores e relógio |
| `jogo-idiomas:conversa` | Partida/registro da conversa livre, índice e relações |
| `jogo-idiomas:fila` | Fila offline de evidências aguardando sincronização com a conta |
| `jogo-idiomas:conta` | Estado da conta no aparelho (`id`, última sincronia e pendências) |
| `jogo-idiomas:livro:<lang>` | Livro local do Caderno "Meu progresso" por idioma (`de`, `fr`, `ja`, `zh`, `arz`, `ar`) |
| `jogo-idiomas:camadas` | Original, romanização, tradução |
| `jogo-idiomas:conversa-continua` | Preferência de conversa contínua (microfone automático) |
| `jogo-idiomas:carimbosVistos` | Contagem vista por cidade |
| `jogo-idiomas:estiloAndar` | Estilo de caminhada |

Também há `jogo-idiomas:dadosLocais:marca` no localStorage, **metadado** de última gravação (não é uma chave de progresso). O espelho nativo contém `{v:1, atualizadoEm, chaves}`, com valores string no mesmo formato que o jogo grava. Localizações para os Bundle IDs padrão:

- macOS com App Sandbox: `~/Library/Containers/br.com.mnrs.idiomas.jogo.macos/Data/Library/Application Support/br.com.mnrs.idiomas.jogo.macos/dados-locais-v1.json`.
- iOS: `<container do app>/Library/Application Support/br.com.mnrs.idiomas.jogo.ios/dados-locais-v1.json`.

O caminho efetivo aparece em `window.__JOGO_APP__.dadosLocaisCaminho`. O WebKit conserva localStorage; a ponte espelha gravações em Application Support com atraso de até 800 ms, flush ao suspender/fechar, escrita atômica e merge que não apaga chaves ausentes. Snapshot vazio, inválido ou anterior é rejeitado; a leitura de um snapshot v1 antigo recupera as chaves válidas mesmo que outra preferência esteja corrompida. A hora do snapshot é a da escrita, não a do envio. Em caso de perda do localStorage, a hidratação precede a migração do save e o boot; as versões legadas v1/v2 continuam migráveis. `?bot=1` não lê/escreve nenhum dado do jogador nem invoca o espelho. Desinstalar o app, apagar o container ou trocar Bundle ID/equipe não faz parte dessa garantia. Morte abrupta antes do flush pode perder o espelho dos últimos instantes; arquivo de versão desconhecida ou estruturalmente ilegível é preservado para recuperação, não apagado.

## 4. Conteúdo local, #653 e rede

- Bundle inclui as cidades disponíveis, modelos, texturas, animações, chunks/dados, áudio pré-gravado e manifesto de voz; fontes de sistema não dependem de CDN. Auditoria verifica presença dos recursos obrigatórios e bytes/SHA-256 de cada clipe declarado, dependências do entrypoint e referências HTML/CSS.
- Não há segundo pipeline de compressão de GLB/texturas nem segunda tela de loading. O Mac copia `dist/`. O iPhone consome `--pacote-leve`, `PACOTE_LEVE_653` ou candidatos `dist-leve/manifest.json`, `dist-leve/arquivos.json`, `dist-leve/`, `dist/pacote-leve.json`, `dist/leve/`. Um manifesto explícito inválido reprova; sobreposição parcial mantém complementos de `dist/`. O relatório identifica `pacoteLeve653.consumido`, modo, fonte, complemento e origem por arquivo.
- Na revisão #685 **não havia a saída real da #653** na branch; integração de diretório/lista foi testada com fixtures, o iPhone real desta entrega web usa `fallback-dist-perfil-leve-aguardando-653` (perfil leve, não compressão leve de assets). Ver [evidências finais](../docs/evidencias/issue-654/).
- Conversa e sincronização usam a API opcional do servidor, sem chaves no navegador. Se `navigator.onLine` for falso, o motor local responde sem fetch; a ponte nativa sem API ou com falha de conectividade retorna 503, sem esperar rede; conexão aparentemente disponível mas com servidor preso tem timeout de 5 s no runtime. Sem rede, abertura, controles, save, exploração, viagem e áudios pré-gravados não dependem da API.

### Autenticação da conta no app (Cloudflare Access Service Token)

1. No Cloudflare Zero Trust (`Access → Service Auth → Service Tokens`), crie um Service Token e copie `CF-Access-Client-Id` e `CF-Access-Client-Secret`.
2. Na aplicação do Cloudflare Access que protege `idiomas.mnrs.com.br/jogo/api/*`, adicione uma política **Service Auth** liberando esse Service Token (mantendo o login interativo para navegadores).
3. No servidor (`magalu`), configure em `/etc/jogo-idiomas/conversa.env` (permissão `600`, fora do Git) o domínio/AUD do Access e o mapeamento do Service Token para a sua conta, e rode `sudo systemctl restart jogo-conversa`.
4. No Mac, copie `apple/Local.xcconfig.example` para `apple/Local.xcconfig` (ignorado pelo Git — **nunca commitar**) e preencha `JOGO_ACCESS_CLIENT_ID` e `JOGO_ACCESS_CLIENT_SECRET`.
5. Gere o app atualizado com `./apple/instalar-mac-iphone.sh --so-mac` (ou sem `--so-mac` para Mac + iPhone); com as duas chaves vazias o app continua compilando e jogável 100% offline.
6. Abra o app com rede e confirme no Caderno que a conta sincroniza e volta a atualizar ao retornar ao primeiro plano (`jogo:app-ativo`).

## 5. Validação honesta

| Verificação | Linux | MacBook / iPhone |
| --- | --- | --- |
| TypeScript, testes, gates, build web /jogo/, empacotamento e hash | Ver [logs da #685](../docs/evidencias/issue-685/) | Reproduzível |
| PBX, schemes, plist, entitlements, ícones e scripts | Estrutural/estática, gerador determinístico | Abrir/compilar com Xcode; actool e assinatura reais ainda não executados |
| Provas do Swift real | Suíte CLI adicionada, **pulada** sem Swift/WebKit | `npx vitest run scripts/apple-projeto.test.ts` executa `apple/Tests/AppleRegression.swift` no Mac |
| Fluxo E2E dos dois perfis | [JSON final](../docs/evidencias/issue-654/validacao-offline.json) — Chromium headless, HTTP loopback e bridge v1 simulados; não WKWebView | Confirmar modo avião na WKWebView de ambos |
| Mach-O, assinatura e instalação | **Não** (Linux sem Xcode) | Executar instalador; verificar abertura e atualização assinada no iPhone |
| Controles, safe-area, áudio físico, desempenho Apple | Sem julgamento visual nem FPS de hardware emulado | Checklist abaixo |

### Checklist do dono (MacBook e iPhone)
- Após instalar, desligar Wi-Fi/dados móveis **antes da primeira abertura**; entrar em Freiburg A1, andar (WASD/setas ou toque), ouvir a fala gravada da Frau Hug e salvar uma palavra.
- Abrir conversa livre offline, trocar camadas e estilo de andar, visitar os carimbos, viajar para Strasbourg; confirmar que o modo offline não impede progresso.
- Fechar/reabrir; instalar nova build com os mesmos IDs por cima e repetir a abertura offline sem perder a cidade, progresso, conversa e preferências.
- No Mac, confirmar foco de teclado ao abrir e voltar à janela, áudio real e fluidez. No iPhone, testar retrato/paisagem, notch/área segura, toque, teclado, sem bounce acidental e fala nos alto-falantes/fones. Em iOS o WKWebView fica dentro da área segura nativa (apenas fundo se estende além dela).
