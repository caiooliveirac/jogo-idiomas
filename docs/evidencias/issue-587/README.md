# Issue #587 — evidências (r2t3 da #559)

Merge de `origin/main` (96 arquivos, sem conflitos) + ajuste de `src/core/cairo-mapa.test.ts`
(`md.npcs` 6 → 8, `md.conversa` mantido em 6). Check completo verde.

- `ancestor.txt` — `git merge-base --is-ancestor origin/main HEAD` sai 0 + topo do log.
- `check.log` — `npm run check`: 172 arquivos / 3148 testes verdes.
- `build.log` — `npm run build` verde.
- `metas-cairo.log` — `npm run metas -- cairo`: npcs 8/10, conversa 6/6, missões 0/8.
- `metas-min8.log` — `npm run metas -- cairo --eixo npcs --minimo 8` sai 0 (8/8).
- `lexico-cairo.log` — `npm run lexico -- cairo`: Nada a corrigir em cairo.
- `manifest.log` — `public/voz/manifest.json`: 6425 clipes, 0 duplicatas, kyoto 1224 / cairo 263 (zeinab 44, hoda 38).
