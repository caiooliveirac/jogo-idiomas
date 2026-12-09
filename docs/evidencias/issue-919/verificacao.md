# Evidência de verificação — Issue #919 (Xi'an · desafios pedagógicos 4 → 6)

## Resumo da entrega
- Eixo `desafios` de **Xi'an · Beiyuanmen**: **4 → 6** (meta final 8), preservando intactos `xian-qingzhensi`, `xian-liangpi`, `xian-zhonglou` e `xian-bangmang`.
- Novos desafios adicionados em `src/content/xian-desafios.ts` e storylets em `src/content/xian-storylets.json`:
  1. `xian-lazi` (*A pimenta de Xi'an*, `fala-livre`, `skill: fala`, NPC `sujing`, nós `sujing_lazi` → `hejie_lazi` → `fangli_lazi`, `fimFlags: ['lazi:fangli']`, storylet `sujing-lazi`, abertura em `laobai:roujiamo`, encerramento em `notFlags: ['lazi:sujing', 'lazi:fangli']`).
  2. `xian-ditu` (*O mapa do bairro*, `leitura-identificar`, `skill: leitura`, NPC `aqiang`, nós `aqiang_ditu` → `laozhou_ditu` → `liushifu_ditu`, `fimFlags: ['ditu:liushifu']`, storylet `aqiang-ditu`, abertura em `yangayi:piying`, encerramento em `notFlags: ['ditu:aqiang', 'ditu:liushifu']`).
- Honestidade de modalidade mantida: sem cobertura de `.mp3` em Xi'an (0/1010 clipes), nenhum desafio ou storylet declara `escuta`.
- Nenhum bloqueio por nível (`bloqueadaPorNivel: false`, `porNivel` distinto em A1/A2/B1).
- Todos os arquivos alterados ficam estritamente dentro da zona `cidade:xian` (além desta evidência em `livre`).

## Comandos executados e resultados

### 1. Metas de Xi'an
- `npm run metas -- xian --eixo desafios --minimo 6`
  - Saída: `Xi'an · Beiyuanmen · desafios pedagógicos com situação: 6 / 6 ✓ bateu, pare aqui` (exit 0)
- `npm run metas -- xian`
  - `desafios pedagógicos com situação: 6 / 8`
  - `já existe: xian-qingzhensi, xian-liangpi, xian-zhonglou, xian-bangmang, xian-lazi, xian-ditu`
  - `→ próximo: xian-desafios-8 [mission, grupo xian:gente]`

### 2. Zonas
- `npm run zonas -- --base origin/main --zona cidade:xian`
  - Saída: `dentro da zona cidade:xian` (exit 0)

### 3. Régua lexical de Xi'an
- `npm run lexico -- --cidade xian`
  - Saída: `Nada a corrigir em xian.` (exit 0)

### 4. Teste da cidade
- `npx vitest run src/core/xian-desafios.test.ts`
  - Resultado: **1 arquivo, 6 testes aprovados (0 falhas)**.

### 5. Verificação completa e build de produção
- `npm run check && npm run build`
  - `tsc -p .`: sem erros
  - `vitest run`: **297 arquivos aprovados (297/297)** · **5102 testes aprovados | 1 expected fail | 1 skipped (5104)**
  - `scripts/curriculo.mjs --checar`: `matriz do currículo em dia`
  - `scripts/validar-entrega.mjs`: `=== VALIDAÇÃO DE ENTREGA: PASS ===` (`Cidades validadas: 6 · Quests: 29 · Desafios: 31`; `[PASS] xian (zh)`)
  - `npm run build`: cliente gerado em 1.69s, servidor gerado em 674ms (exit 0).
