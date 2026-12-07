# Issue #418 — Freiburg · ruas nomeadas 2 → 3

Rua nova: **Salzstraße** `{ de: (47.5, 16.5), ate: (58.5, 16.5), largura: 6 }` — 11 m × 6 m, segue o eixo do Bächle (z = 16,5) desde a ponta da água até o arco do Schwabentor.

- `metas-freiburg.txt` — `npm run metas -- freiburg` (ruas nomeadas 3 / 3; demais metas batidas inalteradas)
- `metas-ruas-minimo-3.txt` — `npm run metas -- freiburg --eixo ruas --minimo 3` → exit 0
- `check.txt` — `npm run check` completo (101 arquivos, 1250 testes, exit 0)
- `build.txt` — fim do `npm run build` (exit 0)
- `folgas.json` — folgas medidas da faixa (sólido mais próximo = face oeste do Schwabentor 0,75 m; ponta do Bächle 1,0 m do eixo / 0,75 m da laje; Konviktstraße 5,7 m)
