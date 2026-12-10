# Evidências de verificação — Issue #852 (parte r2t4 da missão #819)

Data: 2026-12-09 · Branch: `agente/852-aplicar-ajuste-aula-no-prompt-dois-canai`

## 1. Verificação completa (`npm run check && npm run build`)

- **Exit code:** `0`
- **TypeScript (`tsc -p .`):** 0 erros
- **Vitest (`vitest run`):** `273 passed (273)` arquivos de teste · `4399 passed | 1 expected fail | 1 skipped (4401)`
- **Validações estáticas e de conteúdo:**
  - `vozes.mjs --juntar`: `7274 clipes de 6 cidades → public/voz/manifest.json`
  - `assets-mobile.mjs --indice`: `160 ativos (128 modelos + 0 texturas mobile)`
  - `peso.mjs`: OK (`peso fixo por sessão: 7253 B ≈ 2072 tokens`)
  - `curriculo.mjs --checar`: `matriz do currículo em dia`
  - `lista-alvo.mjs de --checar` / `--nivel A2`: `em dia`
  - `validar-entrega.mjs`: `PASS` nas 6 cidades
  - `escala.mjs`: OK
- **Build (`npm run build`):**
  - Cliente (`vite build`): `✓ built in 1.66s` (`dist/assets/main-*.js`, `dist/assets/main-*.css`)
  - Servidor (`vite build -c server/vite.config.ts`): `✓ built in 474ms` (`dist-server/conversa.mjs`)

## 2. Testes direcionados da entrega

Comando executado antes da verificação completa:
```bash
npx vitest run \
  src/core/conversa/conversa.test.ts \
  src/core/conversa/ficha-derivada.test.ts \
  src/core/conversa/morador.test.ts \
  src/ui/conversa-livre.test.ts \
  src/ui/cairo-rtl.test.ts \
  src/core/conversa/cairo.test.ts \
  src/core/conversa/xian.test.ts \
  src/core/conversa/freiburg.test.ts \
  src/core/conversa/strasbourg.test.ts \
  src/core/conversa/kyoto.test.ts \
  src/core/conversa/dublin.test.ts \
  src/core/conversa/aprendizado.test.ts \
  src/core/conversa/voz-interrupcao.test.ts \
  server/modelo.test.ts
```

- **Resultado:** `14 passed (14)` arquivos · `339 passed (339)` testes em `12.95s`
  - `src/core/conversa/conversa.test.ts` (32 testes): `REGRAS_VERSAO = 'conversa-2026.12.15'`; dois canais, premissa da relação, correção focada, não encerramento precoce e ausência de ensino opcional nos 6 idiomas; `lerResposta` preservando até 4 balões em `fala` e até 3 itens em `ensino` com `nota` até 1200 chars; `fichaDoMorador` emitindo/omitindo `Jeito de ensinar:`; `contextoCurto` com idioma do aparte por nível e hooks `pauta`/`fase` estritamente sem efeito quando ausentes.
  - `src/core/conversa/ficha-derivada.test.ts` (21 testes): desacoplado de cobertura parcial de `FICHAS` (inclui teste com cobertura autoral simulada de 100%); valida `jeitoDeEnsinar` coerente em todo o piso derivado.
  - `src/core/conversa/morador.test.ts` (6 testes): intacto.
  - `src/ui/conversa-livre.test.ts` (22 testes): `renderEnsinoHtml` agrupando 1–3 itens em `.cl-ensino-grupo` preservando `.cl-ensino`, camadas ocultas, escape HTML, notas longas, direção RTL/LTR em árabe (`arz`), CSS atualizado e selo `.cl-offline` preservado.
  - `src/ui/cairo-rtl.test.ts` (13 testes) + suítes das 6 cidades + `server/modelo.test.ts`: sem regressão.

## 3. Métricas observadas do motor após a mudança

- **`REGRAS_VERSAO`:** `conversa-2026.12.15`
- **Limites em `lerResposta` (`src/core/conversa/resposta.ts`):**
  - `fala`: até **4** balões curtos
  - `ensino`: até **3** itens (descartando itens sem `orig` antes de aplicar o teto)
  - `ensino[].nota`: até **1200** caracteres
- **Tamanho de `regrasComuns(lang)` (prefixo estável em cache):**

| Idioma | Cidade | Caracteres |
| --- | --- | ---: |
| `en` | Dublin | 14 037 |
| `de` | Freiburg | 13 728 |
| `fr` | Strasbourg | 13 589 |
| `ja` | Kyoto | 13 557 |
| `zh` | Xi'an | 12 932 |
| `arz` | Cairo | 13 219 |

- **Tamanho de `contextoCurto(c)` (Kyoto / Haruto, abertura):**
  - Nível `A1`: **1405** caracteres (< 1500)
  - Nível `A2`: **1353** caracteres (< 1500)
- **Piso derivado com `jeitoDeEnsinar` (`fichasDaCidade(city, {}, CANONICAL_KNOWLEDGE.npcs)`):**
  - **84 / 84** moradores com cena nas 6 cidades (Freiburg: 20, Strasbourg: 12, Kyoto: 18, Cairo: 10, Xi'an: 10, Dublin: 14), todos com `jeitoDeEnsinar` preenchido e emitido por `fichaDoMorador`.
