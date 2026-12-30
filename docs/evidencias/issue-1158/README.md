# Evidências — #1158 (`cor2x` da #1070)

Rodada 2 de 2 de ajustes sobre a missão #1070 (**Faíscas criativas de pedagogia** / protótipo **Conta da palavra**):

1. **Runtime (`src/core/conta-palavra.ts` + `src/core/prototipo-pedagogia.test.ts`):** guarda de idempotência sobre lousa já quitada (`desfecho: 'ja-quitada'` em `tentarQuitarConta` e retorno sem mutação em `registrarAjudaConta`), impedindo duplicação de evidência ou sobrescrita da quitação original; suíte dedicada ampliada para **24 testes** (24/24 verdes).
2. **Autoria Gemini (`REQ-1`) e crivo/vault sincronizados (`REQ-2`):** [`docs/missoes/issue-1070/propostas-gemini.md`](../../missoes/issue-1070/propostas-gemini.md) integralmente reescrita por **Gemini** (7 mecânicas nativas da cidade viva, com #1 *Conta da palavra* ancorada na semente *"dívidas de palavras"* e 6 novas criações de Gemini: *Eco do vizinho*, *Placa que mudou de manhã*, *Pedido pela metade no balcão*, *Quadro de trocas da praça*, *Senha da hora certa* e *Troco de registro*), estabelecendo duas IAs distintas frente a `propostas-claude.md` (`grok`, #1076) sem falsificar autoria de Claude; [`crivo-e-finalistas.md`](../../missoes/issue-1070/crivo-e-finalistas.md) e [`vault-ideias-pendentes.md`](../../missoes/issue-1070/vault-ideias-pendentes.md) atualizados para as 15 propostas correntes e 24 testes.
3. **Sem navegador:** em obediência à regra do dono (05/12/2026), nenhum browser Playwright/Chromium foi aberto nesta rodada.

## Arquivos nesta pasta

- [`integridade.json`](integridade.json) e [`integridade.txt`](integridade.txt): recibo criptográfico gerado por `npm run integridade -- --saida docs/evidencias/issue-1158` sobre o commit `48ba0957895e27cb9626ca38f1e47c3f237b9d91` (`sha256:51473eed1d19882082df037acf4e67a606c5d6da51ca57262f651046f54f1811`, 1499 arquivos na impressão, `limpoAntes: true`, `limpoDepois: true`).
  - `npm run lexico`: exit 0 (`dentro da régua`, 6 s).
  - `npm run check`: exit 0 (345 arquivos, 6071 testes passaram, 0 falhas, `Roteiro roteiro-de-a1-b1 validado ... erros: 0`, `VALIDAÇÃO DE ENTREGA: PASS`, 970.4 s).
  - `npm run build`: exit 0 (cliente + servidor, 2 builds, 44.2 s).
  - Conferência em qualquer commit após commit só de evidência ou squash merge: `npm run integridade -- --conferir docs/evidencias/issue-1158/integridade.json`.
- [`alvo-24-testes.log`](alvo-24-testes.log): `npx vitest run src/core/prototipo-pedagogia.test.ts --reporter=verbose --no-color`, 24/24 passaram, exit 0.
- [`escopo-links.log`](escopo-links.log): conferência sobre o commit `48ba0957`:
  - `caminho_antigo_dado_freiburg_hits=0` em `docs/missoes/issue-1070/` e `src/`;
  - `markdown_links_total=48`, `broken=0` nos 4 arquivos de `docs/missoes/issue-1070/`;
  - `lista_efetiva_ok=52/52` (`missing=0`) em `docs/evidencias/issue-1141/lista-efetiva.txt`;
  - `merge_tree_diff_empty=true` frente a `origin/main` (`fd9d0946`; `is_ancestor_by_sha=false` em função do squash merge de #1152).

## Referência histórica de UI (sem reabrir navegador)

As medições históricas de `390×844` e `1280×800` com capturas permanecem em [`docs/evidencias/issue-1099/metricas-ui.json`](../issue-1099/metricas-ui.json). No HEAD atual, a conformidade estrutural de UI/CSS para `REQ-5` é validada sem navegador pelo teste #23 em `src/core/prototipo-pedagogia.test.ts`.
