# Issue #439 — Xi'an · Beiyuanmen: ruas nomeadas 0 → 1 (北院门 · Beiyuanmen)

- `metas.log`: `ruas nomeadas 1 / 3`; demais eixos iguais (ambiente 3, área ≥ 15000, marcos 3, interiores 1).
- `metas-ruas-minimo.log`: `npm run metas -- xian --eixo ruas --minimo 1` → `1 / 1 ✓ bateu, pare aqui` (exit 0).
- `check.log`: `npm run check` exit 0 — 113 arquivos / 1437 testes (após atualizar com a `main` ec53d075), peso, currículo, validar-entrega, escala.
- `build.log`: `npm run build` exit 0.

Geometria medida pelos testes (`src/core/xian-ruas.test.ts`): faixa x ∈ [−2, 2], z ∈ [−21, 29] (50 m × 4 m, rumo −z);
folga ≥ 0,6 m de todo sólido (fachadas em x = ±4,5; banco (−3,6, 22) a 0,825 m); árvores a 1,0 m; 2 m até a face
sul da 鼓楼 (z −23); porta do 老马泡馍馆 (fora) a 1,4 m da guia; 0 amostras bloqueadas a 0,25 m; rotas do início e do
西安站 pela faixa até a Torre, a Loja de Paomo e a Mesquita (−17, −8).
