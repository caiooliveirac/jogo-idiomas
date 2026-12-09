# Evidências de verificação — Issue #986 (Cairo · Shari' al-Muizz: desafios 0 → 2)

## Comandos executados

1. `npx vitest run src/core/cairo-desafios.test.ts src/core/cairo-fanus.test.ts src/core/cairo-dikka.test.ts src/core/cairo-fios-2-revisao.test.ts src/core/cairo-fios-4-revisao.test.ts src/core/cairo-kora.test.ts src/core/mundo-integridade.test.ts`
   - Resultado: **7 passed (7)**, **200 passed (200)** — inclui `src/core/cairo-desafios.test.ts` (**6 passed (6)**), validando schema (`CHALLENGE_SCHEMA`), `lang: 'arz'`, `porNivel` distinto em A1/A2/B1, `bloqueadaPorNivel: false`, honestidade de modalidade (zero `escuta`, confirmando 0 `.mp3` físicos do Cairo), ancoragem nos 6 nós existentes em A1/A2/B1 com currículo `arz` válido, `vocabAlvo` em `cairo.lexicon`, storylets correspondentes, `validateStoryletWorld`, `validateWorldContent` e caminho real no motor (`newGame`, `resolveNpcNode`, `resolveNpcStorylet`, `npcProgress`, `openDialogNode`, `activeChallenge`, `sayFree`, `choose`).

2. `npm run metas -- cairo`
   - `desafios pedagógicos com situação`: **2 / 8** (`cairo-fanus`, `cairo-dikka`).
   - Próximo lote sugerido automaticamente pela fila: `cairo-desafios-4`.

3. `npm run metas -- cairo --eixo desafios --minimo 2`
   - Saída: `Cairo · Shari' al-Muizz · desafios pedagógicos com situação: 2 / 2 ✓ bateu, pare aqui` (código `0`).

4. `npm run check && npm run build`
   - `scripts/vozes.mjs --juntar`: 8077 clipes de 6 cidades → `public/voz/manifest.json`.
   - `scripts/assets-mobile.mjs --indice`: 160 ativos → `public/perfis-assets.json`.
   - `tsc -p .`: 0 erros.
   - `vitest run`: **311 passed (311)**, **5488 passed | 1 expected fail | 1 skipped (5490)**.
   - `scripts/peso.mjs`: OK (7236 B ≈ 2067 tokens).
   - `scripts/curriculo.mjs --checar`: matriz do currículo em dia.
   - `scripts/lista-alvo.mjs de --checar` / `--nivel A2`: em dia.
   - `scripts/validar-entrega.mjs` e `scripts/escala.mjs`: OK.
   - `vite build` (app em 1.57s + servidor `conversa.mjs` em 501ms): verde.

5. `npm run zonas -- --base origin/main --zona cidade:cairo`
   - Arquivos em `cidade:cairo`: `src/content/cairo-desafios.ts`, `src/content/cairo-storylets.json`, `src/content/cairo.ts`, `src/content/cairo-fanus.ts`, `src/content/cairo-dikka.ts`, `src/core/cairo-desafios.test.ts`, `src/core/cairo-dikka.test.ts`, `src/core/cairo-kora.test.ts`.
   - Arquivo em `livre`: `docs/evidencias/issue-986/verificacao.md`.
   - Única exceção fora da zona: `comum: src/content/desafios.ts` (+3 linhas: import e `...QUESTS_CAIRO` em `QUESTS`, indispensável para `src/core/mundo-integridade.test.ts` e `validateStoryletWorld`).
