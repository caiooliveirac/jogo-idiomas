# Evidência de verificação — Issue #752

Data: 2026-12-08
Branch: `agente/752-unificar-barra-da-cena-criar-ponte-em-po`

## Verificação completa (`npm run check && npm run build`)

- `node scripts/vozes.mjs --juntar`: OK (`6808 clipes de 6 cidades → public/voz/manifest.json`)
- `node scripts/assets-mobile.mjs --indice`: OK (`147 ativos → public/perfis-assets.json`)
- `tsc -p .`: OK (0 erros)
- `vitest run`: **246 arquivos passados (246), 3910 testes passados | 1 skipped (3911)**
- `node scripts/peso.mjs`: OK
- `node scripts/curriculo.mjs --checar`: OK
- `node scripts/lista-alvo.mjs de --checar` / `--nivel A2 --checar`: OK (`em dia`)
- `node scripts/validar-entrega.mjs`: OK
- `node scripts/escala.mjs`: OK
- `npm run build`: OK (cliente `1.27s`, servidor `354ms`)

## Cobertura específica da issue #752

- `src/core/game.test.ts` (29/29):
  - Ponte em português na cena (`sayFree`): reformula opção no idioma da cidade, sem `nodeMistakes++`, sem `stats.mistakes++`, sem `wie_bitte`, registra apenas exposição/apoio (`producaoPropria: false`, `assists: ['glosa']`, `demonstrado === 0`), e preserva erro para tentativas não casadas no idioma alvo.
- `src/ui/hud.test.ts` (38/38):
  - `renderDialogHtml()` com corpo rolável (`.dialogo-corpo`), barra fixa única (`.dialogo-barra`) e no máximo 1 campo `<input>` + 1 botão `🎤` em todos os estados (`null`, `palavras`, `profissao`, `perguntar`).
  - Sub-painel exclusivo (`≤ 1` aberto por vez) e alternância interativa em `createHud` pelo botão único `💡` e abas.
  - Todos os botões interativos de `#dialogo` marcados com `.alvo-toque`.
  - `visualViewport` atualizando `--vv-altura` e mantendo foco visível com `scrollIntoView({ block: 'nearest' })` sem roubar foco ao abrir.
  - Ponte em português visível em B1 sem precisar de 2 erros.
  - `dir="rtl"` preservado para `arz`/`ar`.
- `src/ui/vocab.test.ts` (18/18):
  - `computeVocabPlacement` e `createVocabController` posicionam `#vocab-painel` no hemisfério oposto à fala ou painel ativo (`#dialogo`/`.cl`) em 390×844 e 1440×900 sem sobreposição.
  - Assinatura de `renderVocabText` preservada intacta.
- `src/ui/cairo-rtl.test.ts` (13/13), `src/ui/theo-bis-ui.test.ts` (25/25), `src/core/sem-glosa.test.ts` (37/37), `src/core/strasbourg-roux-theo.test.ts` (17/17): todos verdes.
