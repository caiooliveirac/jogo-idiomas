# Issue #343 — Freiburg cresce para leste (medidas, sem navegador)

- bounds antes: `{ minX: -60, maxX: 57, minZ: -49.5, maxZ: 67.5 }` → 117 × 117 = **13689 m²**
- bounds depois: `{ minX: -60, maxX: 73.5, minZ: -49.5, maxZ: 67.5 }` → 133,5 × 117 = **15620 m²**
- vagas do casario: 39 → 56 (+17), todas entre 6,5 e 15 alturas do herói (proporcao.test.ts)
- 8 caixas novas no fim de `boxes` (casario sorteado das casas antigas não muda), todas `kind: 'casa'` com `frente` explícita

## Vagas novas (altura / herói 1,74 m, mesma conta de proporcao.test.ts)

| modelo | x | z | fachada (m) | prof. (m) | alturas de gente |
|---|---|---|---|---|---|
| casa1 | 51.0 | -42.8 | 9.00 | 13.5 | 12.14 |
| casa2 | 60.0 | -42.8 | 9.00 | 13.5 | 11.44 |
| casa6 | 69.0 | -45.3 | 8.50 | 9 | 7.20 |
| casa7 | 69.0 | -36.8 | 8.50 | 9 | 10.03 |
| casa8 | 69.0 | -28.3 | 8.50 | 9 | 10.21 |
| casa9 | 69.0 | -19.8 | 8.50 | 9 | 8.64 |
| casa11 | 61.1 | -10.9 | 8.25 | 9.25 | 8.79 |
| casa12 | 69.4 | -10.9 | 8.25 | 9.25 | 7.17 |
| casa16 | 61.1 | -1.6 | 8.25 | 9.25 | 9.57 |
| casa17 | 69.4 | -1.6 | 8.25 | 9.25 | 10.10 |
| casa3 | 69.0 | 7.9 | 9.75 | 9 | 10.56 |
| casa8 | 69.0 | 25.7 | 10.88 | 9 | 12.43 |
| casa9 | 69.0 | 36.6 | 10.88 | 9 | 11.06 |
| casa13 | 53.3 | 36.8 | 7.50 | 10.5 | 7.51 |
| casa18 | 55.1 | 54.8 | 8.25 | 25.5 | 6.99 |
| casa1 | 63.4 | 54.8 | 8.25 | 25.5 | 11.13 |
| casa2 | 71.6 | 54.8 | 8.25 | 25.5 | 10.49 |

## Vãos medidos entre paredes (casario.test.ts, desconta o raio do corpo)

| trecho | ponto | eixo | vão mínimo exigido |
|---|---|---|---|
| Konviktstraße | (55, -25) | z | ~20,5 m (≥ 6,5) |
| Oberlinden diante do Schwabentor | (61, 8) | z | ~9,75 m (≥ 6,5) |
| largo sudeste | (60, 27) | x | ≥ 6,5 |
| viela oeste da Salzstraße | (45.75, 37) | x | 7,5 m |
| viela leste | (60.75, 37) | x | 7,5 m |

## Verificação

- `npm run metas -- freiburg --eixo area --minimo 15000` → exit 0 (ver `metas-depois.txt`)
- `npm run check` → verde (80 arquivos de teste, 913 testes)
- `npm run build` → verde
