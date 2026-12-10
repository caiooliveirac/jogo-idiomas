# Issue #1029 — Freiburg conversa 10/15 (evidências)

Saídas dos comandos de verificação do lote (5 novos moradores com ficha rica: seidel, lena, mia, hoffmann, meier).

- [metas.txt](metas.txt) — `npm run metas -- freiburg` (eixo conversa: 10/15, ids na ordem do elenco).
- [metas-conversa-10.txt](metas-conversa-10.txt) — `npm run metas -- freiburg --eixo conversa --minimo 10` (sai 0).
- [zonas.txt](zonas.txt) — `npm run zonas -- --base origin/main --zona cidade:freiburg` (dentro da zona).
- [vitest.txt](vitest.txt) — os 5 arquivos de teste do lote (89 testes, todos verdes).
- [check.txt](check.txt) — `npm run check` (saída final, exit 0).
- [build.txt](build.txt) — `npm run build` (built final, exit 0).
