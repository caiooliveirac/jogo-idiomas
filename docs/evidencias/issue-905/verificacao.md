# Evidência de verificação — Issue #905 (Xi'an · desafios pedagógicos 2 → 4)

## Resumo da entrega
- Eixo `desafios` de **Xi'an · Beiyuanmen**: **2 → 4** (meta final 8), preservando intactos `xian-qingzhensi` e `xian-liangpi`.
- Novos desafios adicionados em `src/content/xian-desafios.ts` e storylets em `src/content/xian-storylets.json`:
  1. `xian-zhonglou` (*O sino e o tambor*, `leitura-identificar`, `skill: leitura`, NPC `liushifu`, nós `liushifu_zhonglou` → `laozhou_zhonglou` → `aqiang_zhonglou`, `fimFlags: ['zhonglou:aqiang']`, storylet `liushifu-zhonglou`).
  2. `xian-bangmang` (*O QR da farmácia*, `fala-livre`, `skill: fala`, NPC `fangli`, nós `fangli_bangmang` → `hejie_bangmang` → `sujing_bangmang`, `fimFlags: ['bangmang:sujing']`, storylet `fangli-bangmang`).
- Ajuste de integridade nos nós ancorados (`src/content/xian-zhonglou.ts` e `src/content/xian-bangmang.ts`): removidas cópias literais do `de` visível dentro de `producoes` (regra `production-copy` de `validateStoryletWorld`), substituindo cada uma por variante própria dentro do léxico da cena para manter ≥ 3 variantes em todos os níveis.
- Ajuste de condição `notFlags` nos novos storylets (`["zhonglou:liushifu", "zhonglou:aqiang"]` e `["bangmang:fangli", "bangmang:sujing"]`) para impedir reabertura do nó inicial no meio do fio após reset de visita.

## Comandos executados e resultados

### 1. Metas de Xi'an
- `npm run metas -- xian --eixo desafios --minimo 4`
  - Saída: `Xi'an · Beiyuanmen · desafios pedagógicos com situação: 4 / 4 ✓ bateu, pare aqui` (exit 0)
- `npm run metas -- xian`
  - `desafios pedagógicos com situação: 4 / 8`
  - `já existe: xian-qingzhensi, xian-liangpi, xian-zhonglou, xian-bangmang`
  - `→ próximo: xian-desafios-6 [mission, grupo xian:gente]`

### 2. Zonas
- `npm run zonas -- --base origin/main --zona cidade:xian`
  - Saída: `dentro da zona cidade:xian` (exit 0)

### 3. Régua lexical de Xi'an
- `npm run lexico -- --cidade xian`
  - Saída: `Nada a corrigir em xian.` (exit 0)

### 4. Testes focados de Xi'an
- `npx vitest run src/core/xian-fios-4-revisao.test.ts src/core/xian-desafios.test.ts src/core/xian-zhonglou.test.ts src/core/xian-bangmang.test.ts`
  - Resultado: **4 arquivos, 136 testes aprovados (0 falhas)**.

### 5. Verificação completa e build de produção
- `npm run check && npm run build`
  - `tsc -p .`: sem erros
  - `vitest run`: **289 arquivos aprovados (289/289)** · **4935 testes aprovados | 1 expected fail | 1 skipped (4937)**
  - `scripts/curriculo.mjs --checar`: `matriz do currículo em dia`
  - `scripts/validar-entrega.mjs`: `=== VALIDAÇÃO DE ENTREGA: PASS ===` (`Cidades validadas: 6 · Quests: 26 · Desafios: 28`; `[PASS] xian (zh)`)
  - `npm run build`: cliente gerado em 2.08s, servidor gerado em 453ms (exit 0).
