# Evidências — Issue #1057 (Interface moderna 3D, retratos chibi e `/jogo/3d/`)

## Arquivos entregues e métricas

| Arquivo | Tamanho (bytes) | Observação |
| --- | ---: | --- |
| `3d/index.html` | 26 644 | Página mobile-first (`/jogo/3d/`), CSS moderno completo, sem fontes remotas nem pixel art |
| `src/cliente3d/retratos.ts` | 21 857 | 6 retratos chibi SVG vetoriais originais (`CC0-1.0`) + montagem DOM/SVG sem `innerHTML` |
| `src/cliente3d/ui3d.ts` | 32 066 | `criarUI3D`, `calcularDeslocamentoTeclado`, paridade total com `ControladorUI2D` + `definirOpacidadeFade` e `mostrarAvisoCurto` |
| `src/cliente3d/ui3d.test.ts` | 30 352 | 7 suítes headless sem navegador com espionagem de `console.error`/`console.warn` |

## Verificações executadas (sem navegador)

1. `npm run typecheck && npx vitest run src/cliente3d/ui3d.test.ts`
   - `tsc -p .`: 0 erros.
   - `vitest run src/cliente3d/ui3d.test.ts`: 1 arquivo / 7 testes passando (~29 ms), 0 chamadas a `console.error` ou `console.warn`.
2. `npm run check && npm run build`
   - `Test Files`: 332 passed (332)
   - `Tests`: 5911 passed | 1 expected fail | 3 skipped (5915)
   - `peso.mjs`, `curriculo.mjs`, `lista-alvo.mjs`, `validar-entrega.mjs`, `escala.mjs`: todos verdes.
   - `vite build` (cliente e servidor): concluídos com código 0.
3. Isolamento verificado por `git status`:
   - Nenhum arquivo em `src/cliente2d/`, `2d/`, `vite.config.ts` ou `zonas.json` foi modificado.
