# Evidências — #1138 (cor3 da #1070)

O gate de aceite parou em `dados-aceite-incompletos` porque não conseguiu ler
`src/core/prototipo-pedagogia.ts` nem `src/content/freiburg-prototipo-pedagogia.ts`.
Os dois arquivos agora existem, são código e dado de runtime e estão ligados em `src/main.ts`.

| Arquivo | O que é |
|---|---|
| [`src/core/prototipo-pedagogia.ts`](../../../src/core/prototipo-pedagogia.ts) | Entrada da fatia: contrato `PrototipoPedagogiaDef`, `validarPrototipoPedagogia` (cruza o manifesto com moradores, léxico, idioma e A1/A2/B1 da cidade), `contasAtivas` e `contaDaRota` (interruptor `ativo`), reexporta o motor `conta-palavra.ts` |
| [`src/content/freiburg-prototipo-pedagogia.ts`](../../../src/content/freiburg-prototipo-pedagogia.ts) | Dados de Freiburg (`CONTAS_FREIBURG`, antes `freiburg-contas.ts`, movido com `git mv` sem mudar uma linha do dado) e o manifesto `PROTOTIPO_PEDAGOGIA_FREIBURG` |
| [`src/core/prototipo-pedagogia.test.ts`](../../../src/core/prototipo-pedagogia.test.ts) | 21 testes; 19–21 são novos |

- [`alvo-21-testes.log`](alvo-21-testes.log): `npx vitest run src/core/prototipo-pedagogia.test.ts --reporter=verbose`, 21/21, exit 0.
- [`prova-interruptor.log`](prova-interruptor.log): com `contasAtivas` ignorando `ativo`, o teste 21 falha; sem a alteração, passa.
- [`check.log`](check.log): `npm run check` completo (termina em `CHECK_EXIT:`).
- [`build.log`](build.log): `npm run build` (termina em `BUILD_EXIT:`).

Os logs das rodadas anteriores (`issue-1099`, `issue-1135`) citam `src/content/freiburg-contas.ts`:
eram verdade no commit em que rodaram e não foram reescritos.
