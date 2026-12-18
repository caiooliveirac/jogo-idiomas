# Evidências · #1112 (correção rodada 2 da missão #1068)

O que pesava no aceite era o **REQ-6**: a execução limpa de `npm run lexico && npm run check && npm run build`, com exit 0, que a revisão da rodada 1 deixou "pendente, sem presumir verde". Esta pasta traz essa execução completa no commit integrado e a mudança de runtime que amarra a régua do léxico ao roteiro dentro do `check`.

| Arquivo | O que prova |
|---|---|
| `integridade.txt` | Log completo, sem cores ANSI, de `npm run lexico && npm run check && npm run build` rodados em sequência num único comando, no commit `2471d064` (1ª linha). Resultado: `lexico` "Nós novos: dentro da régua"; vitest com **336/336 arquivos** e **5968 testes** (1 expected fail e 4 skipped, já existentes); `peso`, currículo e lista-alvo A1/A2 em dia; `Roteiro roteiro-de-a1-b1 validado … régua do léxico estrita nas semanas jogáveis · erros: 0`; `VALIDAÇÃO DE ENTREGA: PASS`; os dois `vite build` ok; última linha `exit=0`. Depois do check e do build, `git status` ficou limpo. |
| `regua.jsonl` | Régua estrita (a mesma do `npm run lexico`, sem pular `antigos` nem `excecoes`) nos **7 nós × 3 níveis** da semana 1 jogável: 0 achados e nenhuma isenção. Com a régua no contexto, `validarRoteiro` dá `[]`. Há dois casos negativos. (1) `opa_probe` em `antigos` com fala longa em A1: o `npm run lexico` (só nós novos) acha **0**, e `validarRoteiro` dá 3 erros `regua`. (2) Exceção para `hug_leihwort`: 1 erro `regua`. |
| `negativo-cli.txt` | O mesmo caso (1), só que nos comandos reais: `npm run lexico` sai **0** ("dentro da régua"), e `node scripts/validar-entrega.mjs` sai **1** com `[roteiro:regua] … opa_probe: isento da régua`. Foi rodado numa cópia temporária do `regua-base.json`, restaurada em seguida (`git diff` vazio). |

## Por que a mudança de runtime

O contrato da missão diz que a régua do `npm run lexico` passa em todo diálogo novo. Essa régua só mede nós fora de `scripts/dados/regua-base.json › antigos` e pula as `excecoes`. Uma linha nesse JSON tirava o arco inteiro da régua sem que nenhum comando reclamasse: o `lexico` dizia "dentro da régua" e o `check` ficava verde. Agora:

- `validarRoteiro` (`src/core/roteiro.ts`) recebe a régua pelo contexto (`ContextoRoteiro.regua`, código `regua`) e reprova, em toda semana jogável, qualquer achado ou isenção nos nós da semana (`nosDaSemana`: convite, empréstimos, virada, carimbo, ritual, reencontros e o fecho de `next`);
- `reguaDoRoteiro` (`src/core/lexico.ts`) monta essa régua estrita a partir dos mesmos dados do CLI;
- `scripts/validar-entrega.mjs`, etapa do `npm run check`, injeta a régua.

O jogo não importa o léxico: a régua só chega pelo contexto de quem valida.

## Como reproduzir

```bash
npm run lexico && npm run check && npm run build; echo exit=$?
npx vitest run src/core/roteiro.test.ts src/core/lexico.test.ts src/core/validar-entrega.test.ts
```
