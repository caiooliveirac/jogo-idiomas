---
name: jogo-semana
description: Planejar ou escrever um arco, capítulo ou semana jogável do jogo de idiomas, com motivo para o jogador voltar. Use para "missão", "quest", "arco", "capítulo", "história nova", "retenção".
---
# Semana jogável
Encanação de missão (arquivo, registro na cidade, memória, teste que acusa falta): `npm run novo -- <slug> --npc <id>`. Gaste token só nas falas.

A unidade de entrega é uma semana de jogo, não uma cena solta. Comece pela skill `jogo-premissa` (ano de estrada, Wanderbuch, faíscas). Contexto: vault `roteiro/inicio.md` (espinha, elenco, decisões abertas) e `ideias.md`. Por morador, use `npm run fatia`.

**Ordem de trabalho:** 1) pagar promessas que o jogo já faz (fala que anuncia algo que não existe); 2) portar do legado (`docs/inventario/jogo-antigo.json`; mistério do pão, revisão no enredo, turnos e barquinho da Mia já estão escritos lá); 3) só então ideia nova, pela skill `jogo-ideias`.

**Cada situação declara:**
- tamanho: pequena (até 1 min), média (3–5 min) ou grande (capítulo, 10–15 min);
- dia da semana real em que acontece, se tiver (feira seg–sex 7h30–13h30, sábado feira grande, domingo sem feira);
- **motivo de retorno** (pelo menos um): fio aberto · compromisso marcado · vínculo (alguém nota a volta) · projeto em andamento · revisão que virou pedido de morador;
- a fala exata que muda uma ação e o erro que rende cena;
- o que estará diferente quando o jogador voltar (flag lida por **outro** morador; confira com `npm run consequencias`).

**Semana mínima:** 1 arco em capítulos com gancho entre eles, ~7 médias, ~14 pequenas, ritual curto de chegada (pedido da manhã com palavra da fila de revisão), toda sessão fecha um laço e abre outro.

**Nunca:** punir falta (o que era de sábado volta no sábado seguinte), XP anunciado como motivo, ranking, vida ou energia, API paga, história obrigatória. Especificidade cultural verificável (fonte no PR), como "Lange Rote mit oder ohne Zwiebeln".

Cada cena com `curriculo: [ids]` da lição sugerida (skill `jogo-curso`).

**Provar:** `npm run check` (inclui a régua de aquisição: skills `jogo-vocabulario` e `jogo-aprender`, `npm run lexico`); `npm run consequencias` sem escolha órfã nova; no PR, a tabela situação × motivo de retorno e o que só o Caio julga jogando (`jogo-playtest`).
