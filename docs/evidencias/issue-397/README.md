# Issue #397 — Strasbourg: ruas nomeadas 0 → 1 (Rue Mercière)

- `metas.log`: `ruas nomeadas 1 / 3`, `já existe: Rue Mercière`; demais eixos iguais.
- `metas-ruas-minimo.log`: `npm run metas -- strasbourg --eixo ruas --minimo 1` → `1 / 1 ✓ bateu, pare aqui` (exit 0).
- `check.log`: `npm run check` exit 0 — 100 arquivos / 1229 testes (rebaseado sobre a main c330b170), peso, currículo, validar-entrega, escala.
- `build.log`: `npm run build` exit 0.

Geometria medida pelos testes (`src/core/strasbourg-ruas.test.ts`): faixa x ∈ [−3, 3], z ∈ [−23, 5] (28 m × 6 m);
folga mínima a qualquer sólido = 1,00 m exatos (fachadas em x = ±4); 8 m à fachada da Cathédrale; 10 m à Kammerzell;
8 m à Boulangerie Roux; 6,2 m além da copa da árvore (−10, −18); ≥ 19 m do Ill; 0 amostras bloqueadas a 0,25 m.
