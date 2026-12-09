# Evidências — Issue #785 (Closes #642)

Motor: resposta que fecha a conversa mostra todas as falas válidas e respeita `l.if`.

## Arquivos alterados (zona `motor`)
- `src/core/game.ts`: extensão de `Bubble` (`lines?: Line[]`), helper puro `bubbleLines`, duração proporcional (`4 + (n - 1) * 3` s), filtro por `has(s, l.if)` no fechamento sem `next` (incluindo `noteHeard` e `recordWordsFromLines` para todas as falas válidas e nenhum balão/registro quando todas são filtradas) e filtro de `l.if` em `recordDialogCluesInDiary`.
- `src/core/turista.ts`: `registrarFalasHistorico` registra todas as falas de `bubbleLines(g.state.bubble)`.
- `src/ui/hud.ts`: `renderBubbleHtml` aceita `Line | readonly Line[]` preservando retrocompatibilidade para 1 fala e renderizando `.balao-fala` por fala (sem repetir o falante consecutivo, exibindo mudança de `who`, isolando `dir="rtl"` e `<small>` por fala); bloco `#balao` usa `bubbleLines`, `bubbleKey` completo, resolução de linha no clique `.vocab-alvo` via `data-line` e `speak(lines)`.
- `index.html`: espaçamento/separador `.balao-fala + .balao-fala`, `max-width: min(280px, calc(100vw - 24px))` e regra RTL `#balao .balao-fala > span[dir="rtl"] { display: block; }`.
- `src/core/game.test.ts` e `src/ui/hud.test.ts`: testes determinísticos sem navegador cobrindo `mia_c3` (A1/A2/B1, com e sem `vogt:hilft`), `hoffmann_c2` (4 falas em A1), `seidel_oi` (`meier` → `seidel`), caso de borda com todas as falas filtradas, `recordDialogCluesInDiary`, `renderBubbleHtml` (LTR, multi-falante e RTL Cairo `arz`) e `createHud().update()` (clique `.vocab-alvo` da 2ª fala + sequência de áudio `speak(lines)`).

## Resultados de verificação
- `npx vitest run src/core/game.test.ts src/ui/hud.test.ts src/ui/cairo-rtl.test.ts src/core/turista.test.ts`: **4 arquivos, 105 testes passaram** (`game.test.ts`: 38, `hud.test.ts`: 35, `cairo-rtl.test.ts`: 13, `turista.test.ts`: 19).
- `npm run check`: **código 0**
  - `tsc -p .`: OK
  - `vitest run`: **258 arquivos passaram, 4041 testes passaram, 1 skipped (4042)**
  - `peso`: OK (`7253 B ≈ 2072 tokens`)
  - `curriculo --checar`: OK
  - `lista-alvo de A1` e `A2`: em dia
  - `validar-entrega`: OK
  - `escala`: OK
- `npm run build`: **código 0** (cliente `vite build` em 1.50s; servidor SSR `dist-server/conversa.mjs` em 489ms).
- `npm run zonas -- --base origin/main --zona motor`: conferido após commit (exit 0).
