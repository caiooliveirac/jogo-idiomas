# Evidências — #1138 (cor3 da #1070)

O gate de aceite parou em `dados-aceite-incompletos` porque não conseguiu ler
`src/core/prototipo-pedagogia.ts` nem `src/content/freiburg-prototipo-pedagogia.ts`.
Os dois arquivos agora existem, são código e dado de runtime e estão ligados em `src/main.ts`.

Arquivos em uso nesta fatia:

| Arquivo | O que é |
|---|---|
| [`src/core/prototipo-pedagogia.ts`](../../../src/core/prototipo-pedagogia.ts) | Entrada em uso: contrato `PrototipoPedagogiaDef`, `validarPrototipoPedagogia` (cruza o manifesto com moradores, léxico, idioma e A1/A2/B1 da cidade), `contasAtivas` e `contaDaRota` (interruptor `ativo`), reexporta o motor `conta-palavra.ts` |
| [`src/content/freiburg-prototipo-pedagogia.ts`](../../../src/content/freiburg-prototipo-pedagogia.ts) | Dado em uso: `CONTAS_FREIBURG` e o manifesto `PROTOTIPO_PEDAGOGIA_FREIBURG` |
| [`src/core/prototipo-pedagogia.test.ts`](../../../src/core/prototipo-pedagogia.test.ts) | Teste em uso da fatia: 21 casos; 19–21 cobrem o manifesto e o interruptor |

Os logs abaixo são evidência da rodada de origem (#1138). Valem para o commit em que rodaram e não foram reescritos:

- [`alvo-21-testes.log`](alvo-21-testes.log): `npx vitest run src/core/prototipo-pedagogia.test.ts --reporter=verbose`, 21/21, exit 0.
- [`prova-interruptor.log`](prova-interruptor.log): com `contasAtivas` ignorando `ativo`, o teste 21 falha; sem a alteração, passa.
- [`check.log`](check.log): `npm run check` completo (termina em `CHECK_EXIT:`).
- [`build.log`](build.log): `npm run build` (termina em `BUILD_EXIT:`).

Também ficam como evidência da rodada de origem, sem reescrita: `docs/evidencias/issue-1099/` (capturas e `metricas-ui.json`) e `docs/evidencias/issue-1135/` (testes, check e build daquela rodada).
