# Verificação — #1166 (cor1xx da #1070)

Correção do achado `REQ-A4`: o gate lia o caminho antigo do dado de Freiburg em `ativos_esperados` e em `requisitos[].evidencias_esperadas` e cobrava um arquivo que o diff já tinha renomeado. A regra agora está no runtime puro da fatia e no teste 25.

## O que o código faz

`reescreverCaminhosRenomeados` e `destinoVigente` em `src/core/prototipo-pedagogia.ts`:

- trocam a origem pelo destino vigente nos dois campos;
- não duplicam o destino se a lista já o tinha;
- não deixam a origem (arquivo ausente) na lista;
- seguem cadeia de renomes até o fim;
- em ciclo, devolvem o caminho original;
- não alteram o objeto recebido;
- requisito sem `evidencias_esperadas` continua sem o campo.

`ARQUIVOS_FATIA_CONTA_PALAVRA` é a lista vigente. `main.ts` segue importando `PROTOTIPOS_PEDAGOGIA` do arquivo novo. A lousa, o CSS e o controlador não mudaram de byte em relação à medição `390×844` / `1280×800`.

## Teste

- Comando: `npx vitest run src/core/prototipo-pedagogia.test.ts --reporter=verbose --no-color`
- Resultado: **25/25** passaram, exit 0. Log: [`alvo-25-testes.log`](alvo-25-testes.log).
- O 25º cobre os dois campos, a ausência do arquivo antigo, o import real em `main.ts` e o sha256 da tela medida.

## Tela medida (sem reabrir navegador)

Blobs git idênticos entre a medição `cfb1cf793784dde98ecce8eff8e126040300582e` e a árvore anterior a este commit:

| Arquivo | blob |
|---|---|
| `src/ui/conta-palavra.ts` | `ea739e273282fd2f31f5c1c3f6f09146e3e6251c` |
| `src/ui/painel.css` | `706f31ba32baef1376711d22dd2f426c6580397c` |

Números da medição (já em `docs/evidencias/issue-1070/metricas-ui.json`): `scrollWidth == clientWidth` em 390 e 1280, cartão em menos de 1 tela, alvos `>= 44px`, `contaPalavraFailedUrls: []`, `pageErrors: []`. O 404 de `/jogo/api/conta` (26 vezes no servidor estático de `dist/`) é a sincronização da conta do jogador (`src/ui/conta.ts`), não a lousa.

## Paridade com `origin/main`

Ver [`ancestralidade.txt`](ancestralidade.txt). Na base `6b7b1228` e de novo no commit `4e214392`:

- `origin/main` = `fd9d09462aa12431a74be91acd6af834506df67d`
- `git merge-base --is-ancestor origin/main HEAD` sai **1** (squash de #1152 tirou o segundo pai). Esta parte não faz merge.
- `git merge-tree --write-tree origin/main HEAD` coincide com `HEAD^{tree}` (`a556d921e88d1a794505c4c4c16974ea2cff3212`).
- `src/core/metas.ts` e `docs/vault-patch.md` sem diff contra `origin/main`.

## Links

49 links markdown relativos em `docs/missoes/issue-1070/`, 0 quebrados. `git grep -inE 'freiburg[-_]contas'` no trabalho: exit 1 (nenhuma ocorrência contígua).
