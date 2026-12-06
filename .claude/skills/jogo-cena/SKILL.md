---
name: jogo-cena
description: Criar uma cena ou cidade nova reaproveitando o motor (controles, diálogo por nível, encontro perder→pedir ajuda→esclarecer→devolver→reencontrar, memória, verificação). Use quando o pedido for um lugar, morador ou aventura nova.
---
# Nova cena / nova cidade

O motor não muda; a cidade é dado. Arquivos de referência: `src/content/freiburg.ts` (falas) e `src/content/freiburg-mapa.ts` (mapa).

1. **Spec primeiro:** `specs/<cena>.md` pelo `specs/_modelo.md` (objetivo, entradas, regras por nível, saídas, aceite com nome de teste) + linha no roteador `inicio.md`; lugares e moradores em `conteudo/<cidade>/`. Decisões sentidas → `01-pendentes.md`.
2. **Mapa greybox** `src/content/<cidade>-mapa.ts`: caixas (prédios com `name` para placa/realce), adereços, o caminho da "coisa que foge" (`water`, `branchOk`, `branchWrong`), âncoras (`start`, NPCs, iscas, obstáculos).
3. **Falas** `src/content/<cidade>.ts`: mesmos nós nos três níveis; cada nó com pelo menos uma escolha `ok` sem `info`; `info` para curiosidade; `ok:false` com `reply` que reformula mais simples; `if`/`!flag` para memória. Preencher `barks`, `tuning`, `lexicon`, `helpers` no idioma da cidade.
4. **Moradores** em `npcs` (posição, nó inicial, flag `done`, cor, `work` para quem trabalha andando). O motor abre a conversa por proximidade, sem código novo. Encontro do tipo barquinho: `lostItem: true` + caminho e âncoras no mapa.
5. **Desafios e RPG:** desafios pelo contrato (`docs/pedagogia.md`, `src/content/desafios.ts`) e previsão de oportunidades antes; cidade é pacote de dados, sem `if` de personagem no core (`docs/direcao.md` regras 2 e 9). Dados RPG: `reward`, `cost` (centavos), `skill` (outras aparecem 🔒), itens em `src/content/rpg.ts` e `eventRewards`.
6. **Mundo:** registrar a cidade em `src/content/world.ts` (conteúdo, mapa, país) e a linha de trem em `rails`; o mapa precisa de `stations`. Testar com `?cidade=<id>` e acrescentar a cidade ao smoke em `scripts/smoke.mjs`.
7. Rodar a skill `jogo-verificar` até o robô terminar nos três níveis (o teste de `world.test.ts` cobre toda cidade registrada).
8. Só então a skill `jogo-vozes` e, depois de aprovado jogando, arte (T-05).

Regra de nível (T-09): o iniciante age por gesto, movimento e duas palavras; o avançado age pelo que ouve fora da tela e pode perguntar por curiosidade. Errar nunca trava.
