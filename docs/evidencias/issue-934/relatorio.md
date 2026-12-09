# Evidências — Issue #934 (Cairo · missões 0 → 2)

## 1. Metas da cidade (`npm run metas -- cairo`)
- Comando: `npm run metas -- cairo --eixo missoes --minimo 2`
- Saída: `Cairo · Shari' al-Muizz · missões (fios do caderno): 2 / 2 ✓ bateu, pare aqui`
- Eixos preservados:
  - `missoes`: `2 / 8` (`fanus`, `dikka`)
  - `npcs`: `10 / 10`
  - `conversa`: `6 / 6`
  - `guia`: `10 / 10`
  - `desafios`: `0 / 8`

## 2. Currículo `arz` (`npm run curriculo -- arz` e `npm run curriculo -- --checar`)
- `matriz do currículo em dia` (exit 0)
- `kallimni-bishweesh`: 35 itens · `ouve e diz` 34 · `só ouve` 0 · `falta` 0 · `sem forma` 1
- `jogo-cairo`: 21 itens · `ouve e diz` 19 · `só ouve` 2 · `falta` 0 · `sem forma` 0
- Lacunas fechadas na fala do jogador (`ouve e diz`):
  - `arz.lex.جامع` (era `falta`) → `ouve e diz`
  - `arz.can.cumprimentar` (era `só ouve`) → `ouve e diz`
  - `arz.gram.preposicoes-de-lugar` (era `só ouve`) → `ouve e diz`
  - `arz.lex.جنيه` (era `só ouve`) → `ouve e diz`
  - `arz.lex.شنطة` (era `só ouve`) → `ouve e diz`
  - `arz.lex.دكة` (era `só ouve`) → `ouve e diz`
  - `arz.can.negociar-no-khan` → `ouve e diz`

## 3. Régua lexical (`npm run lexico -- --cidade cairo`)
- Saída: `Nada a corrigir em cairo.` (exit 0)

## 4. Zona (`npm run zonas -- --base origin/main --zona cidade:cairo`)
- Saída: `dentro da zona cidade:cairo` (todos os arquivos alterados em `cidade:cairo` e esta evidência em `livre`, exit 0)

## 5. Verificação completa (`npm run check && npm run build`)
- `tsc -p .`: exit 0
- `vitest run`: `295 passed (295)` arquivos, `5139 passed | 1 expected fail | 1 skipped (5141)` testes
  - Novos testes dedicados:
    - `src/core/cairo-fanus.test.ts`: 27 passed
    - `src/core/cairo-dikka.test.ts`: 27 passed
- `scripts/peso.mjs`: `7253 B ≈ 2072 tokens`
- `scripts/curriculo.mjs --checar`: `matriz do currículo em dia`
- `scripts/lista-alvo.mjs de --checar` / `--nivel A2 --checar`: exit 0
- `scripts/validar-entrega.mjs` / `scripts/escala.mjs`: exit 0
- `npm run build`: cliente (`✓ built in 1.46s`) e servidor SSR (`✓ built in 453ms`) verdes
