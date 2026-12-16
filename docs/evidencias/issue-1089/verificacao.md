# Evidências de verificação — issue #1089 (parte t3 da #1070)

Data: 2026-12-15 · Branch: `agente/1089-aplicar-crivo-independente-escolher-3-fi` · Zona: `livre`.

## 1. Auditoria fática executada no repositório

| Verificação | Resultado observado |
|---|---|
| Propostas auditadas | 15/15 (`t1`: 8 em `propostas-claude.md`; `t2`: 7 em `propostas-gemini.md`) |
| Decisões do crivo | 3 `finalista`, 7 `banco (nova)`, 1 `portar (legado)`, 2 `fundida`, 2 `descartada` |
| Acesso ao vault `caiooliveirac/jogo-idiomas-vault` | Indisponível (`command -v gh` ausente; `GIT_TERMINAL_PROMPT=0 git ls-remote` retornou `fatal: could not read Username for 'https://github.com': terminal prompts disabled`) |
| `docs/vault-patch.md` | Intocado (`4075 B / 4096 B`; `git diff docs/vault-patch.md` vazio) |
| Handoff pronto em `vault-ideias-pendentes.md` | `917 B / 1024 B` (dentro do teto de 1 KB de `AGENTS.md` §4.2) |
| Nós `semGlosa` reais em Freiburg | Exatamente 12 (`hoffmann_ohne`..`yilmaz_ohne`, conferido contra `src/core/freiburg-sem-glosa.test.ts`) |
| Arquivos `.mp3` reais em `public/voz/` | 6 no repositório inteiro, todos em Freiburg (`hug-zjgggl.mp3`, 3 `passant-*`, 2 `yilmaz-*`); 0 nas outras 5 cidades |
| Léxico e currículo da fatia #1 (`die Tüte`) | 0 termos ausentes em `freiburg.lexicon`; 0 IDs ausentes em `curriculoDe` (`de.lex.Tüte`, `de.can.fazer-compras-de-alimentos`, `de.gram.acusativo-basico`, `de.can.fazer-pedido-cortes`) |

## 2. Portão completo (`npm run check && npm run build`)

- **`npm run check`**: `CHECK_EXIT:0`
  - `tsc -p .`: sem erros
  - `vitest run`: `335 passed (335)` arquivos · `5925 passed | 1 expected fail | 4 skipped (5930)` testes · `424.64s`
  - `node scripts/peso.mjs`: `OK docs/vault-patch.md: 4075 B / 4096 B` · `peso fixo por sessão: 7236 B ≈ 2067 tokens`
  - `node scripts/curriculo.mjs --checar` e `scripts/lista-alvo.mjs`: passou
  - `node scripts/validar-entrega.mjs`: `=== VALIDAÇÃO DE ENTREGA: PASS ===` (`Encomendas validadas: 2 · variantes: 4`; `Descobertas validadas: 2 · variantes: 6`)
  - `node scripts/escala.mjs`: passou
- **`npm run build`**: `BUILD_EXIT:0`
  - Cliente (`vite build`): `✓ built in 2.90s`
  - Servidor (`vite build -c server/vite.config.ts`): `✓ built in 965ms`
- **Sem navegador**: nenhuma captura/Chromium usada (regra do projeto e entrega puramente arquitetural/documental).
