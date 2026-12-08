# Evidências — Issue #665 (t4 da #653)

## Entregáveis verificados
- Harness Playwright comparativo sem capturas de tela: [`scripts/medir-entrada-mobile.mjs`](../../../scripts/medir-entrada-mobile.mjs) (`npm run medir:mobile`)
- Testes unitários sem navegador: [`scripts/medir-entrada-mobile.test.ts`](../../../scripts/medir-entrada-mobile.test.ts) (`7/7` passando)
- Evidências comparativas da missão #653:
  - [`docs/evidencias/issue-653/baseline-main.json`](../issue-653/baseline-main.json) (`origin/main` `e2471263`, `--modo baseline`, `exit 0`)
  - [`docs/evidencias/issue-653/depois-mobile.json`](../issue-653/depois-mobile.json) (`mission/653` `49f07590`, `--modo atual`, `exit 1` esperado pré-merge de `t3` #664 acusando os 57 pedidos `exclusivosDesktop`)
  - [`docs/evidencias/issue-653/medicao-antes-depois.md`](../issue-653/medicao-antes-depois.md) (tabela comparativa, ambiente transparente e roteiro de 5 passos para iPhone físico via `?medir=1`)
