# Evidências — Issue #99 (UI de entrada, saída, fixtures, minimapa e save persistente)

Data: 2026-12-06  
Branch: `agente/99-integrar-ui-de-entrada-saida-fixtures-mi`  
Base: `f7639a4` (`mission/94`)

## 1. Comandos executados e resultados

| Comando | Resultado | Detalhe |
|---|---|---|
| `npx tsc -p .` | PASS | 0 erros de tipagem |
| `npx vitest run src/ui/interior.test.ts` | PASS | 14/14 testes (34–38 ms) |
| `npm run check` | PASS | 30 arquivos, 348/348 testes (16.56 s) + `peso.mjs` + `validar-entrega.mjs` + `escala.mjs` |
| `npm run build` | PASS | `vite build` em 406 ms (`dist/index.html` 25.18 kB, `dist/assets/main-*.js` 180.22 kB) + `dist/escala.json` |

## 2. Cobertura da nova suíte (`src/ui/interior.test.ts` — 14 testes)

- **Renderização pura do painel de inspeção (`renderInteriorInspectHtml`)**:
  - A1 (`gloss: 'sempre'`): tradução direta e botões `.vocab-alvo.alvo-toque` para palavras do `freiburg.lexicon`.
  - A2 (`gloss: 'toque'`) e B1 (`gloss: 'ajuda'`): tradução oculta inicialmente com botão `.glosa.alvo-toque` (`data-interior-action="reveal-gloss"`), revelada ao clicar.
  - Escape XSS em todos os campos (`title`, `subtitle`, `de`, `pt`, `historyNote`, `interiorName`) e no banner (`renderInteriorBannerHtml`).
  - Variantes narrativas por flags em `Bäckerei Hug` (`padaria`, `['devolvido', 'padaria']`, `hug-encomenda:concluida`) e `Antiquariat Weber` (`weber:feito`, `weber:entregue`).
- **Geometria e invariantes sem hardcoding**:
  - Portais na rua (`portal.at`, `portal.returnAt`) e pontos internos (`entry`, `exit.at`, `npc.interactAt`, `fixture.interactAt`) 100% caminháveis.
  - Zero ocorrências de `'hug-padaria'` ou `'weber-alsacia'` em `src/ui/hud.ts`, `src/ui/interior.ts`, `src/main.ts` e `src/core/interiores.ts`.
  - Zero arquivos alterados em `src/render/`.
- **Fluxos completos via `InteriorHost`**:
  - `Bäckerei Hug`: entrar pela porta → conversar com Frau Hug (`dialog` → `hug_oi` antes de `padaria`, `fallbackInspect` após `padaria`) → vitrine de encomenda (`order` via `ORDERS.find` + `activeOrderPointInCity`) → estante de pães (`inspect` persistido) → saída para a praça.
  - `Antiquariat Weber`: entrar pela porta → examinar gravuras e livro de registro (`inspect` persistido) → encomenda de Herr Weber via `InteriorHost` (`order`) → saída para a praça.
- **Persistência (`pedagogia-bridge.ts`, `SAVE_VERSION = 3`)**:
  - Roundtrip completo (`captureMemory` → `serializeSavedMemory` → `loadSavedMemory` → `newGame`) preserva `interior.id`, posição segura, `returnAt`, `visited` e `inspected`.
  - Fallback seguro quando posição salva está bloqueada por móvel.
  - `resetCityVisit` limpa `active` da cidade reiniciada (devolvendo jogador à praça) sem apagar dados de outras cidades.
  - Saves antigos v1/v2/v3 sem `interiors` permanecem idênticos e omitem a chave vazia.
- **Minimapa interno e isolamento da rua**:
  - `createMinimap` desenha planta interna (`floorColor`, `solids`, porta de saída, NPCs, fixtures e jogador) na rotação da câmera e traduz toque para `setTarget` em coordenadas internas.
  - Dentro de um interior, `step()` isola eventos da rua (`atStation`, Bächle, `exploreStep`).
- **Benchmark sem navegador (300 ticks)**:
  - 300 ticks (`dt = 1/30`) cobrindo rua → `Bäckerei Hug` → navegação/colisão/inspeção/saída → `Antiquariat Weber` → navegação/colisão/inspeção/saída concluídos em `< 15 ms` (orçamento `< 250 ms`), sem duplicatas em `visited`/`inspected` e sem travamento na soleira.
