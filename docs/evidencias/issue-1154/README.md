# Evidências — #1154 (`cor1x` da #1070)

Correção do achado real de revisão no motor puro da **Conta da palavra** (`src/core/conta-palavra.ts` + `src/ui/conta-palavra.ts`), ampliação da suíte dedicada para 23 testes (incluindo contrato UI/CSS sem navegador para `REQ-5`), alinhamento da documentação técnica e geração do recibo criptográfico de integridade sobre o estado final testado. Sem navegador (obedecendo à regra do dono).

## Arquivos nesta pasta

- [`integridade.json`](integridade.json) e [`integridade.txt`](integridade.txt): recibo gerado por `npm run integridade -- --saida docs/evidencias/issue-1154` sobre o commit `07bcf18c670389aab2e4a19156caf7c79a0c4477` (`sha256:debab2f385daafc25516ce377c3aa82644b1f5f31bee64012b4c06939083e648`, 1499 arquivos na impressão).
  - `npm run lexico`: exit 0 (`dentro da régua`, 2.7 s).
  - `npm run check`: exit 0 (345 arquivos, 6070 testes passaram, 0 falhas, `Roteiro roteiro-de-a1-b1 validado ... erros: 0`, `VALIDAÇÃO DE ENTREGA: PASS`, 473.6 s).
  - `npm run build`: exit 0 (cliente + servidor, 2 builds, 28 s).
  - Conferência em qualquer commit após squash merge ou commit só de evidência: `npm run integridade -- --conferir docs/evidencias/issue-1154/integridade.json`.
- [`alvo-23-testes.log`](alvo-23-testes.log): `npx vitest run src/core/prototipo-pedagogia.test.ts --reporter=verbose --no-color`, 23/23 passaram, exit 0.
- [`escopo-links.log`](escopo-links.log): conferência no HEAD `07bcf18c`:
  - 0 ocorrências do caminho antigo do dado de Freiburg em `docs/missoes/issue-1070/` e `src/`;
  - 45 links markdown relativos conferidos nos 4 documentos de `docs/missoes/issue-1070/`, 0 quebrados;
  - 52/52 caminhos de `docs/evidencias/issue-1141/lista-efetiva.txt` resolvem no HEAD (0 ausentes);
  - `git merge-tree --write-tree origin/main HEAD` com diff vazio frente a `HEAD` (`merge_tree_diff_empty=true`; `is_ancestor_by_sha=false` devido ao squash merge de #1152).

## Referência histórica de UI (sem reabrir navegador)

As medições de navegador de `390×844` e `1280×800` permanecem em [`docs/evidencias/issue-1099/metricas-ui.json`](../issue-1099/metricas-ui.json) (com as 4 capturas na mesma pasta). Por regra desta rodada (sem Playwright/Chromium), a verificação no HEAD atual foi feita via teste automatizado sem navegador (`prototipo-pedagogia.test.ts` #23) cobrindo `#conta-palavra` em `index.html`, contenção horizontal/vertical e alvos táteis `>= 44px` em `src/ui/painel.css`, e presença de `.alvo-toque` em todos os controles emitidos por `src/ui/conta-palavra.ts`.
