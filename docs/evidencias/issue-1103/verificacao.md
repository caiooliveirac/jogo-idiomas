# Verificação integral do candidato integrado — #1103 (cor1 da missão #1069)

Fecha o REQ-6 da #1069: `npm run check` e `npm run lexico` com exit 0 no SHA final do candidato integrado. `npm run build` também foi rodado.

## SHA verificado

| Item | Valor |
|---|---|
| Commit verificado | `1f79c1383c58d9b806ba4766f744eb503aa733c9` (branch `agente/1103-ajustes-pedidos-pela-revisao-rodada-1-de`) |
| Pai (head de `mission/1069` após #1095) | `d251783a008df3ab9fe28b439dd8fce081074a97` |
| Base da missão (`main`) | `fb3915f672711b3783fd848af41c42d37b153d2d` |
| Conteúdo integrado | t1 (#1082) + t2 (#1084) + r2t4 (#1095) + código desta parte |
| Árvore | `git status --porcelain` vazio antes do check e depois do build |
| Ambiente | Node v24.23.0, Vitest 5.1.2, container Ubuntu 24.04, início 2026-12-18T02:55:13Z |

## Resultado

| Comando | Exit | Tempo | Resultado |
|---|---|---|---|
| `npm run check` | **0** | 7 min 23 s | tudo abaixo |
| ↳ `vozes.mjs --juntar` · `assets-mobile.mjs --indice` | 0 | | 8.341 clipes de 6 cidades; 160 perfis de assets |
| ↳ `tsc -p .` | 0 | | sem erros |
| ↳ `vitest run` | 0 | 425 s | **337/337 arquivos; 5.960 passed, 1 expected fail, 4 skipped (5.965)** |
| ↳ `peso.mjs` | 0 | | `docs/pedagogia.md` 4.545 B / 4.608 B; peso fixo por sessão 7.236 B |
| ↳ `curriculo.mjs --checar` | 0 | | "matriz do currículo em dia" |
| ↳ `lista-alvo.mjs de --checar` (A1 e A2) | 0 | | "lista-alvo de A1: em dia" · "lista-alvo de A2: em dia" |
| ↳ `validar-entrega.mjs` | 0 | | "VALIDAÇÃO DE ENTREGA: PASS"; 6 cidades, 47 quests, 49 desafios; 0 referências a APIs pagas em `src/` (674 arquivos) |
| ↳ `escala.mjs` | 0 | | todas as medidas `OK` |
| `npm run lexico` | **0** | | "Nós novos: dentro da régua." |
| `npm run build` | **0** | 21 s | cliente (436 módulos) e servidor (577 módulos); só o aviso de chunk > 900 kB, que já existia |

Logs completos, sem códigos de cor: [`check.log`](check.log), [`lexico.log`](lexico.log), [`build.log`](build.log).

## Diferença do SHA verificado para o head anterior da missão

`git diff --stat d251783a 1f79c138`:

```
 docs/auditoria-pedagogia.md | 14 ++++++++------
 src/core/cloze.test.ts      | 33 ++++++++++++++++++++++++++++++++-
 src/core/cloze.ts           | 10 +++++++++-
 src/core/pedagogia.ts       | 15 ++++++++++++---
 4 files changed, 61 insertions(+), 11 deletions(-)
```

## O commit desta evidência não muda o resultado

O commit seguinte ao SHA verificado só acrescenta `docs/evidencias/issue-1103/`. Nenhuma etapa do check lê essa pasta: `peso.mjs` mede uma lista fixa de docs e skills; `validar-entrega.mjs` lê `public/voz/`, o código e os docs da constituição; `curriculo.mjs` e `lista-alvo.mjs` leem `src/content/` e `scripts/dados/`; os testes que citam `docs/evidencias` usam caminhos fictícios em diretório temporário. Para conferir:

```
git diff --stat 1f79c1383c58d9b806ba4766f744eb503aa733c9 HEAD   # só docs/evidencias/issue-1103/
```
