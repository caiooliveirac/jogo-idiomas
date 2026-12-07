# Evidências — issue #575 · Cairo · Shari' al-Muizz · ruas nomeadas 0 → 1

Lote de meta (eixo **ruas nomeadas**): declarar a rua principal real `شارع المعز · Shari' al-Muizz`
em `cairoMapa.ruas`, levando o eixo de **0 para exatamente 1** (meta final 3). Sem navegador: só
números, geometria e testes sem WebGL. Julgamento visual é do dono (rota no RESUMO/PR).

## Arquivos
- `metas-antes.txt` — estado no início da sessão: `ruas nomeadas: 0 / 3`.
- `metas-depois.txt` — `npm run metas -- cairo` depois do lote: `ruas nomeadas: 1 / 3`, demais eixos intactos.
- `metas-portao.txt` — `npm run metas -- cairo --eixo ruas --minimo 1` → código **0** ("bateu, pare aqui").
- `check.txt` — `npm run check` completo: `tsc`, `vitest` (**171 arquivos / 3043 testes**, 0 falhas), `peso`,
  `curriculo --checar`, `validar-entrega`, `escala` — tudo verde (código 0).
- `build.txt` — `npm run build` verde (código 0); `dist/metas.json` gerado com `cidades.cairo.ruas = [1, 3]`.

## O que mudou (escopo mínimo)
- `src/content/cairo-mapa.ts`: +9 linhas (comentário + `ruas` com **1** rua). Nada mais tocado
  (`boxes`, `props`, `bounds`, `street`, `anchors`, `labels`, `stations`, `interiors`, `ambiente` intactos).
- `src/core/cairo-mapa.test.ts`: trava `md.ruas` de `toBe(0)` → `toBeGreaterThanOrEqual(1)` (#575).
- `src/core/ruas.test.ts`: checagem de metas inclui Cairo `>= 1` nos dois pontos; texto do `it` atualizado.
- Novas suítes (espelham o padrão de Xi'an #439): `src/core/cairo-ruas.test.ts`,
  `src/render/cairo-ruas.test.ts`, `src/ui/cairo-ruas-minimapa.test.ts`.
- **Zero** modificação em motor (`src/core/ruas.ts`, `src/render/ruas.ts`, `src/render/scene.ts`, `src/ui/minimapa.ts`).

## Geometria da rua (provada por teste)
`{ nome: "شارع المعز · Shari' al-Muizz", de: { x: 0, z: 26 }, ate: { x: 0, z: -54 }, largura: 4 }`
→ 80 m × 4 m, faixa `x ∈ [−2, 2]`, `z ∈ [−54, 26]`. Calçadas de 3 m até as fachadas (x = ±5);
bancos a 1,525 m; pilares do arco a 2,1 m (vão livre de 8,2 m atravessado); returnAt da ahwa a 1,8 m;
estação a 1,2 m ao sul do início; fim 1,55 m ao norte do arco. Textura repetida 40 × 2 (`LADO_TEXTURA = 2`).
