# Issue #882 — Freiburg · Guia 10 → 13 (herr hoffmann, selin, herr vogt)

Evidências geradas nesta execução (sem navegador, como pede a regra do Caio).

- `metas.txt`: `npm run metas -- freiburg` (guia 13/15, já existe inclui os 3 novos).
- `metas-eixo.txt`: `npm run metas -- freiburg --eixo guia --minimo 13` → 13/13, exit 0.
- `zonas.txt`: `npm run zonas -- --base origin/main --zona cidade:freiburg` → dentro da zona (2 arquivos).
- `vitest.txt`: `npx vitest run src/core/freiburg-conhecimento.test.ts src/core/conhecimento.test.ts` → 45 testes verdes (36 de Freiburg + 9 do núcleo).
- Checagens verdes separadas: `npx tsc -p .`, `node scripts/curriculo.mjs --checar`, `node scripts/validar-entrega.mjs`, `node scripts/lista-alvo.mjs de --checar` (A1/A2), `node scripts/peso.mjs`, `node scripts/escala.mjs`.
