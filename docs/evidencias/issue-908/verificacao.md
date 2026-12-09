# Evidências — Issue #908 (Kyoto · Guia 9 → 12)

## Alterações entregues
- `src/content/data/conhecimento/kyoto.json`:
  - Adicionados os perfis `ren`, `aoi` e `sora` (elevando Kyoto de 9 para 12/18 no eixo `guia`, sem alterar os 9 perfis anteriores nem `cities.kyoto`).
  - Adicionadas as intenções `kyoto:ferramentas-ren`, `kyoto:hobbies-aoi` e `kyoto:festival-sora` com fatos canônicos sem preços inventados, perguntas sugeridas e aliases em `pt`, `ja` e `rom`.
  - Incluídos `ren` em `kyoto:oficina-haruto`, `sora` em `kyoto:templo-kosei` e `aoi` em `kyoto:ajuda-costumes` como donos secundários, preservando os demais campos.
- `src/core/kyoto-conhecimento.test.ts`:
  - Atualizado para cobrir os 12 perfis, 13 intenções, consistência `knownIntents ↔ owners`, garantia de ausência de preços inventados, consultas em japonês/romaji/português nos níveis A1/A2/B1, não-regressão das consultas antigas, `askNpc` com tom próprio, encaminhamento honesto com `encaminhamento` no diário e recusa em universo para perguntas de interface.

## Verificações executadas
- `npm run metas -- kyoto --eixo guia --minimo 12` → código `0` (`Kyoto · rua do templo · moradores no Guia (perfil de conhecimento): 12 / 12 ✓ bateu, pare aqui`).
- `npm run metas -- kyoto` → `moradores no Guia (perfil de conhecimento) 12 / 18`, próximo lote `kyoto-guia-15`.
- `npm run zonas -- --base origin/main --zona cidade:kyoto` → código `0` (`dentro da zona cidade:kyoto`).
- `npx vitest run src/core/conhecimento.test.ts src/core/kyoto-conhecimento.test.ts src/core/conhecimento-cidades.test.ts src/core/conhecimento-revisao.test.ts` → 4 arquivos, 85 testes passando.
- `npm run check && npm run build` → código `0`:
  - `tsc -p .`: sem erros.
  - `vitest run`: 292 arquivos passando; 5045 testes passando, 1 falha esperada (`expected fail`), 1 ignorado (`skipped` em `scripts/apple-projeto.test.ts` fora de macOS/Xcode), de 5047.
  - `peso.mjs`, `curriculo.mjs --checar`, `lista-alvo.mjs de --checar` (A1/A2), `validar-entrega.mjs` (6 cidades) e `escala.mjs`: todos verdes.
  - `vite build` (cliente e SSR): concluído sem erros.
