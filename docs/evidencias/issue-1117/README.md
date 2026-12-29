# Evidências · #1117 (correção rodada 3 da missão #1068)

A pendência era o **REQ-6**: rodar `npm run lexico && npm run check && npm run build` com exit 0. A revisão não aceitou o log da rodada 2 porque ele era do commit `2471d064`, no branch, e não do SHA conferido depois do squash. Um log solto não prova a qual código se refere. Por isso a prova agora é um **recibo verificável**, preso ao conteúdo testado.

| Arquivo | O que prova |
|---|---|
| `integridade.json` | Recibo gravado por `npm run integridade`, com estes campos: commit `8d5e71d0`; **impressão** `sha256:0ceafbca…5c79` da árvore git (1479 arquivos, todos menos `docs/evidencias/`); as três etapas com exit 0 (`lexico` 2,6 s, `check` 389,6 s, `build` 19,2 s); árvore limpa antes e depois; `ok: true`. As marcas mostram: léxico "dentro da régua"; **337/337 arquivos** e **5978 testes** do vitest (1 expected fail e 4 skipped, que já existiam); `Roteiro roteiro-de-a1-b1 validado … erros: 0`; `VALIDAÇÃO DE ENTREGA: PASS`; 2 builds. |
| `integridade.txt` | Log completo da mesma execução, sem cores ANSI. A 1ª linha traz o SHA e a impressão, e a última traz `exit=0`. |
| `conferencia.txt` | `npm run integridade -- --conferir` aplicado a três commits. **Vale** para o HEAD com a evidência commitada e para um commit de squash simulado com a mesma árvore (`git commit-tree`). **Não vale** para a base `fd8ed9e0`, e o comando lista os arquivos que mudaram. |

## Por que a impressão e não o SHA

O squash para `mission/1068` cria outro SHA, e o commit desta evidência também. Nenhum dos dois muda o código. A impressão é o sha256 de `modo hash caminho` de cada arquivo versionado fora de `docs/evidencias/`, uma pasta que nada no `check` lê. Por isso ela continua a mesma depois do squash e depois do commit de evidência. Uma mudança de código, conteúdo, ativo ou doc de regra troca a impressão, e o recibo deixa de valer.

## Como conferir (revisão ou orquestrador)

```bash
npm run integridade -- --conferir docs/evidencias/issue-1117/integridade.json --ref <sha integrado>   # exit 0 = mesmo conteúdo, verde
npm run integridade -- --saida docs/evidencias/issue-<n>                                              # refaz a execução num commit limpo
npx vitest run src/core/integridade.test.ts                                                            # 10 testes do recibo
```
