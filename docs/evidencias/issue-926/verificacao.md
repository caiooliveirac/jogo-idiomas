# Evidências de verificação — Issue #926 (Kyoto · rua do templo: desafios 0 → 2)

## Comandos executados

1. `npx vitest run src/core/kyoto-desafios.test.ts`
   - Resultado: **1 passed (1)**, **6 passed (6)** — valida schema (`CHALLENGE_SCHEMA`), `lang: 'ja'`, `porNivel` distinto em A1/A2/B1, `bloqueadaPorNivel: false`, honestidade de modalidade (zero `escuta`), ancoragem nos 6 nós em A1/A2/B1 com currículo `ja`, `vocabAlvo` em `kyoto.lexicon`, storylets correspondentes, `validateStoryletWorld`, `validateWorldContent` e caminho real no motor (`newGame`, `resolveNpcNode`, `resolveNpcStorylet`, `npcProgress`, `openDialogNode`, `activeChallenge`, `sayFree`, `choose`).

2. `npm run metas -- kyoto`
   - `desafios pedagógicos com situação`: **2 / 8** (`kyoto-michi`, `kyoto-shiki`).

3. `npm run metas -- kyoto --eixo desafios --minimo 2`
   - Saída: `Kyoto · rua do templo · desafios pedagógicos com situação: 2 / 2 ✓ bateu, pare aqui` (código `0`).

4. `npm run check && npm run build`
   - `tsc -p .`: 0 erros.
   - `vitest run`: **300 passed (300)**, **5132 passed | 1 expected fail | 1 skipped (5134)**.
   - `scripts/peso.mjs`: 7236 B ≈ 2067 tokens.
   - `scripts/curriculo.mjs --checar`: matriz do currículo em dia.
   - `scripts/lista-alvo.mjs de --checar` / `--nivel A2`: em dia.
   - `scripts/validar-entrega.mjs` e `scripts/escala.mjs`: OK.
   - `vite build` (app + servidor `conversa.mjs`): verde.

5. `npm run zonas -- --base origin/main --zona cidade:kyoto`
   - Arquivos em `cidade:kyoto`: `src/content/kyoto-desafios.ts`, `src/content/kyoto-storylets.json`, `src/content/kyoto.ts`, `src/core/kyoto-desafios.test.ts`.
   - Arquivo em `livre`: `docs/evidencias/issue-926/verificacao.md`.
   - Única exceção fora da zona: `comum: src/content/desafios.ts` (+3 linhas: import e `...QUESTS_KYOTO` em `QUESTS`, indispensável para `validateStoryletWorld` / `validateWorldContent`).
