# Issue #913 — Strasbourg A1, boulangerie, só dados

Prova do pipeline: a instância `strasbourg-padaria-troco-a1` usa o molde `padaria-troco-a1` na unidade `fr-a1-03` sem alterar `src/core/` (lógica). O motor das 5 fases (`src/core/conversa/tarefa.ts`) ainda não está nesta branch (`origin/mission/844` em `2330c37d`). O teste da cidade carrega um validador local com o mesmo nome e os dados reais.

## Conta do pedido

| peça | valor |
|---|---|
| 2 croissants | 2 × 1,20 € = 2,40 € (120 centavos) |
| 1 pain de campagne | 1,50 € (150 centavos) |
| total | 3,90 € (390) |
| pago pelo Bastien | 5,00 € (500) |
| troco certo | 1,10 € (110) |
| troco que a Roux devolve | 0,60 € (60) |

## Rotas, prêmio e reencontro

| rota | qualidade | fala do jogador | prêmio |
|---|---|---|---|
| completa | sozinho | Je voudrais deux croissants et un pain, s’il vous plaît. | desculpas + 1,10 € + `bredele-roux` |
| curta | comAjuda | Deux croissants, s’il vous plaît. | só o troco corrigido (1,10 €), sem item |
| mínima | semNotar | apontar + Deux, s’il vous plaît. | troco fica 0,60 €; o Bastien comenta depois |

Reencontro: Lucie (`Combien ça coûte, un pain ?`), Colette (`Deux kilos de pommes. Ça fait combien ? Cinq.` — 2 kg × 2 € = 4 €, ela diz cinco), Étienne (`Ça fait combien, un pain ?`). As três falas devolvem `fr.can.preco` em `acharItens`.

## Zona

`npm run zonas -- --base origin/main --zona cidade:strasbourg` → saída 0.

```
dentro da zona cidade:strasbourg (7 arquivos)
src/content/conversa/strasbourg.ts
src/content/curriculo/fr.ts
src/content/strasbourg-itens.ts
src/content/strasbourg-tarefas.ts
src/content/strasbourg.ts
src/core/conversa/strasbourg-revisao.test.ts
src/core/strasbourg-tarefas.test.ts
```

Nenhuma linha de motor fora dos testes nomeados da cidade.

## Testes da parte

Comando:

```
npx vitest run src/core/conversa/strasbourg-revisao.test.ts src/core/conversa/strasbourg.test.ts src/core/strasbourg-tarefas.test.ts
```

Resultado (2026-12-09): **3 arquivos, 87 testes, todos verdes** (revisão 49, percurso 35, tarefa 3). Duração 5,49 s.

O hash congelado das fichas Roux/Lucie/Bastien mais as 10 primeiras unidades passou de `712ad4594a7c2186eb7802af7a491188b1d516eba0d2d9d04e93a5c575ef824f` para `9496aeb99ca970f80858158c3434364b8e77bb3e3e56f9610c8fb3bdc7f7b09b`. A ordem dos ids e as fichas não mudam; `fr-a1-03` ganhou `tarefaId`.

Formas novas de `fr.can.preco` (versão do currículo segue `fr-2026.12.4`): `ce n’est pas juste`, `ce n’est pas bon`, `ce n’est pas ça`. `c’est combien` ficou de fora: casa com a fala do Joris « c’est combien de personnes » e sujaria `docs/curriculo/matriz-fr.md`. `node scripts/curriculo.mjs` não alterou `docs/curriculo/` depois disso.

## Verificação completa

`npm run check && npm run build` — resultado registrado abaixo quando a rodada terminar.
