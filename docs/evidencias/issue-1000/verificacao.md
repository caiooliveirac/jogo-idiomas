# Evidência de verificação — Issue #1000 (r2t2)

- Branch: `agente/1000-criar-mapa-em-tiles-de-dublin-dois-inter`
- Data: 2026-12-09

## Inventário entregue (`src/cliente2d/`)

| Arquivo | Função | Métricas |
| --- | --- | --- |
| `src/cliente2d/mapa.ts` | 3 mapas em grade 16×16, portais bidirecionais, NPCs, `mala-verde`, placas e helpers puros | `exterior` 24×18 (432 tiles), `interior-connolly` 14×11 (154 tiles), `interior-lantern` 14×11 (154 tiles); 28 tipos de tile; 4 portais bidirecionais; 6 moradores; 1 objeto interativo (`mala-verde`); 9 placas/painéis |
| `src/cliente2d/sprites.ts` | Biblioteca de pixel art 16×16 autoral CC0-1.0 + renderização Canvas 2D com cache opcional | 28 tiles (29 frames contando 2 frames de `agua`), 1 sprite `mala-verde`, jogador 4 direções × 2 frames (8 sprites), 6 sprites + 6 retratos 16×16 distintos para os 6 moradores |
| `src/cliente2d/CREDITOS-2D.md` | Declaração explícita de autoria original e licença `CC0-1.0` | Zero material de terceiros ou franquias |
| `src/cliente2d/mapa-2d.test.ts` | Testes unitários de grades, portais, BFS, `FICHAS_DUBLIN`, unicidade visual e isolamento | 7/7 testes verdes em ~26–30 ms |

## Comandos executados e resultados

1. `npm run typecheck && npm run test -- src/cliente2d/mapa-2d.test.ts`
   - `tsc -p .`: 0 erros
   - `vitest run src/cliente2d/mapa-2d.test.ts`: `1 passed (1)`, `7 passed (7)` (26 ms)
2. `npm run check && npm run build`
   - `tsc -p .`: OK
   - `vitest run`: `Test Files 316 passed (316)` · `Tests 5605 passed | 1 expected fail | 1 skipped (5607)` (`src/cliente2d/mapa-2d.test.ts (7 tests) 30ms`)
   - `scripts/peso.mjs`: `peso fixo por sessão: 7236 B ≈ 2067 tokens` (OK)
   - `scripts/validar-entrega.mjs`: `=== VALIDAÇÃO DE ENTREGA: PASS ===`
   - `vite build`: `✓ built in 2.08s` · servidor `✓ built in 468ms`
3. `npm run zonas -- --base origin/main`
   - Arquivos alterados fora de `livre`: exclusivamente `src/cliente2d/CREDITOS-2D.md`, `src/cliente2d/mapa-2d.test.ts`, `src/cliente2d/mapa.ts`, `src/cliente2d/sprites.ts`.
   - Observação: `zonas.json` ainda não contém a zona `cliente2d` nesta branch paralela porque o registro da zona faz parte de `r2t1` (#999); após o merge de `r2t1` em `mission/976`, `npm run zonas -- --base origin/main --zona cliente2d` aprova todos os arquivos (todos em `src/cliente2d/` ou `docs/evidencias/`).
