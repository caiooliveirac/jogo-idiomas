---
name: nova-cena
description: Criar uma cena ou cidade nova reaproveitando o motor (controles, diálogo por nível, encontro perder→pedir ajuda→esclarecer→devolver→reencontrar, memória, verificação). Use quando o pedido for um lugar, morador ou aventura nova.
---
# Nova cena / nova cidade

O motor não muda; a cidade é dado. Arquivos de referência: `src/content/freiburg.ts` (falas) e `src/content/freiburg-mapa.ts` (mapa).

1. **Vault primeiro:** `conteudo/<cidade>/<lugar>.md` com lugares, moradores (endereço, rotina, jeito de falar) e o que o idioma destrava em A1/A2/B1. Decisões sentidas → `01 Pendentes do Caio.md`.
2. **Mapa greybox** `src/content/<cidade>-mapa.ts`: caixas (prédios com `name` para placa/realce), adereços, o caminho da "coisa que foge" (`water`, `branchOk`, `branchWrong`), âncoras (`start`, NPCs, iscas, obstáculos).
3. **Falas** `src/content/<cidade>.ts`: mesmos nós nos três níveis; cada nó com pelo menos uma escolha `ok` sem `info`; `info` para curiosidade; `ok:false` com `reply` que reformula mais simples; `if`/`!flag` para memória. Preencher `barks`, `tuning`, `lexicon`, `helpers` no idioma da cidade.
4. Ligar em `src/main.ts` (import da cidade) e rodar a skill `verificar` até o robô terminar nos três níveis.
5. Só então a skill `vozes` e, depois de aprovado jogando, arte (T-05).

Regra de nível (T-09): o iniciante age por gesto, movimento e duas palavras; o avançado age pelo que ouve fora da tela e pode perguntar por curiosidade. Errar nunca trava.
