# Evidências — Issue #965 (Kyoto · desafios pedagógicos com situação: 2 → 4)

## Resumo dos comandos de verificação

1. **Meta do eixo (`npm run metas -- kyoto --eixo desafios --minimo 4`)**:
   - Código de saída: `0`
   - Saída: `Kyoto · rua do templo · desafios pedagógicos com situação: 4 / 4 ✓ bateu, pare aqui`
   - `npm run metas -- kyoto`: `desafios pedagógicos com situação: 4 / 8` (`kyoto-michi, kyoto-shiki, kyoto-aji, kyoto-omiyage`)

2. **Testes direcionados de Kyoto**:
   - Comando: `npx vitest run src/core/kyoto-desafios.test.ts src/core/kyoto-aji.test.ts src/core/kyoto-omiyage.test.ts src/core/kyoto-matsuri.test.ts src/core/kyoto-michi.test.ts`
   - Resultado: `5 passed (5)` · `118 passed (118)` (`kyoto-desafios.test.ts`: 6/6, `kyoto-aji.test.ts`: 27/27, `kyoto-omiyage.test.ts`: 27/27, `kyoto-matsuri.test.ts`: 31/31, `kyoto-michi.test.ts`: 27/27)

3. **Verificação completa (`npm run check && npm run build`)**:
   - `tsc -p .`: aprovado sem erros
   - `vitest run`: `Test Files 304 passed (304)` · `Tests 5217 passed | 1 expected fail | 1 skipped (5219)`
   - `scripts/peso.mjs`, `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs` (A1/A2), `scripts/validar-entrega.mjs` (`PASS` — `Cidades validadas: 6 · Quests: 35 · Desafios: 37`), `scripts/escala.mjs`: todos aprovados
   - `npm run build`: cliente (`dist/`, 2.46s) e servidor SSR (`dist-server/conversa.mjs`, 626ms) gerados sem erros

4. **Verificação de zona (`npm run zonas -- --base origin/main --zona cidade:kyoto`)**:
   - Código de saída: `0`
   - Apenas arquivos da zona `cidade:kyoto` (`src/content/kyoto-desafios.ts`, `src/content/kyoto-storylets.json`, `src/core/kyoto-desafios.test.ts`) e `livre` (`docs/evidencias/issue-965/verificacao.md`).

## Desafios adicionados (preservando `kyoto-michi` e `kyoto-shiki`)

| Desafio | Storylet | NPC inicial | Nós ancorados | Modalidade / Skill | `exigeProducao` | `vocabAlvo` (presente em `kyoto.lexicon`) |
|---|---|---|---|---|---|---|
| `kyoto-aji` | `daiki-aji` | `daiki` | `daiki_aji`, `kenji_aji`, `yuki_aji` | `leitura-identificar` / `leitura` | `false` | `原材料`, `卵`, `小麦`, `だんご`, `おちゃ` |
| `kyoto-omiyage` | `sato-omiyage` | `sato` | `sato_omiyage`, `sota_omiyage`, `aoi_omiyage` | `fala-livre` / `fala` | `true` | `お土産`, `めいし`, `ありがとう`, `お寺` |
