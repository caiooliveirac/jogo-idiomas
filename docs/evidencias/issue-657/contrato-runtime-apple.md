# #657 — runtime web offline para o app Apple (contrato com t2/t3)

## O que o jogo lê do wrapper (antes do boot, `WKUserScript .atDocumentStart`)
- `window.__JOGO_APP__ = { plataforma: 'macos'|'ios', perfil: 'desktop'|'leve', versao, bundleId, esquema: 'jogo-idiomas', apiBase?, dadosLocaisCaminho? }`
  - lido por `src/ui/app-ambiente.ts › lerAmbienteApp()` (malformado ⇒ trata como web);
  - perfil gráfico: `src/render/gpu.ts › perfilLeve()` — `?leve=1/0` manda; senão `perfil` do app; senão `ehCelular()` (web).
    `perfil` ausente: iOS ⇒ leve, macOS ⇒ desktop.
- `window.__JOGO_DADOS_INICIAIS__ = { v: 1, atualizadoEm, chaves } | null` ⇒ `hidratarDadosLocais` antes do primeiro `storage.load()` (nunca no `?bot=1`).

## O que o jogo manda ao wrapper
- `webkit.messageHandlers.jogoDadosLocais.postMessage({ v: 1, atualizadoEm: <ms>, chaves: { <chave>: <string> } })`
  - só chaves do catálogo e só valores válidos (nunca vazio);
  - agrupado: 800 ms após a última gravação; imediato em `jogo:flush-dados`, `pagehide` e `visibilitychange → hidden`.
- O Swift deve gravar o objeto inteiro (substituição atômica) e devolvê-lo em `__JOGO_DADOS_INICIAIS__` na próxima abertura.

## Inventário dos dados locais (`CHAVES_DADOS_LOCAIS`)
| chave | dono | conteúdo |
|---|---|---|
| `freiburg-memoria-v1` | `src/ui/memoria.ts` | save principal versionado (`SAVE_VERSION`, migra v1/v2 na leitura) |
| `jogo-idiomas:conversa` | `src/ui/conversa-livre.ts` | partida local da conversa livre |
| `jogo-idiomas:camadas` | `src/ui/conversa-livre.ts` | camadas visíveis (orig/rom/pt) |
| `jogo-idiomas:carimbosVistos` | `src/ui/painel.ts` | carimbos já vistos por cidade |
| `jogo-idiomas:estiloAndar` | `src/ui/acoes-heroi.ts` | jeito de andar escolhido |

Metadado fora do catálogo (não é progresso, não vai ao espelho): `jogo-idiomas:dadosLocais:marca` = hora (ms) da última gravação local.

## Regra de hidratação
1. chave ausente/inválida no localStorage e válida no snapshot ⇒ restaura;
2. as duas válidas e diferentes ⇒ só restaura se `snapshot.atualizadoEm > marca local`; para `freiburg-memoria-v1` também exige
   peso de progresso (visitas·1000 + palavras + cidades·10) do snapshot ≥ local;
3. snapshot vazio, inválido, de outra versão ou com chave desconhecida ⇒ ignora; nunca escreve vazio por cima de nada.

## Rede
- Conversa livre: `apiBase` (padrão `lerAmbienteApp().apiBase` = `/jogo/api`), `timeoutMs` (padrão 5000, `AbortController`);
  com o fetch do navegador e `navigator.onLine === false`, nenhuma chamada: motor local na hora.
- Vozes: manifesto pelo `BASE_URL` (sem host); erro transitório tenta 2×, e a primeira fala tenta de novo enquanto nada carregou;
  esquema local com `status 0` e corpo válido conta como carregado.

## Verificação automatizada (sem navegador)
`window.__fb.appInfo()` ⇒ `{ nativo, plataforma, perfil, apiBase, versao?, bundleId?, dadosLocaisCaminho?, perfilLeve, chavesLocais }`.
