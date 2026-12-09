# Evidência de verificação — Issue #953 (Xi'an · desafios pedagógicos 6 → 8)

## Resumo da entrega
- Eixo `desafios` de **Xi'an · Beiyuanmen**: **6 → 8** (meta final **8 / 8** atingida), preservando intactos `xian-qingzhensi`, `xian-liangpi`, `xian-zhonglou`, `xian-bangmang`, `xian-lazi` e `xian-ditu`.
- Novos desafios adicionados em `src/content/xian-desafios.ts` e storylets em `src/content/xian-storylets.json`:
  1. `xian-jiaren` (*A encomenda da mãe*, `fala-livre`, `skill: fala`, NPC `sujing`, nós `sujing_jiaren` → `fangli_jiaren` → `liushifu_jiaren`, `fimFlags: ['jiaren:liushifu']`, storylet `sujing-jiaren`, abertura em `sujing:kuaidi`, encerramento em `notFlags: ['jiaren:recado', 'jiaren:liushifu']`).
  2. `xian-meitian` (*O tambor de cada dia*, `leitura-identificar`, `skill: leitura`, NPC `aqiang`, nós `aqiang_meitian` → `laozhou_meitian` → `hejie_meitian`, `fimFlags: ['meitian:hejie']`, storylet `aqiang-meitian`, abertura em `aqiang:dagu`, encerramento em `notFlags: ['meitian:aqiang', 'meitian:hejie']`).
- Ajustes pontuais dentro da zona `cidade:xian` exigidos pelo contrato de storylets/lexicon:
  - `src/content/xian.ts`: 6 entradas no `lexicon` (`手机`, `打电话`, `妈妈`, `爸爸`, `姐姐`, `几口人`) para ancorar o `vocabAlvo` de `xian-jiaren`.
  - `src/content/xian-jiaren.ts` e `src/content/xian-meitian.ts`: remoção de variantes de `producoes` idênticas ao `de` visível (regra `production-copy` de `validateStoryletWorld`) e uniformização de pontuação em A1 de `hejie_meitian` (`我头疼，有药吗？`) para casar com a reformulação da Hé Jiě.
  - `docs/curriculo/matriz-zh.md`: regenerada com `npm run curriculo`.
- Honestidade de modalidade mantida: sem cobertura de `.mp3` em Xi'an (0/1010 clipes), nenhum desafio ou storylet declara `escuta`.
- Nenhum bloqueio por nível (`bloqueadaPorNivel: false`, `porNivel` distinto em A1/A2/B1).
- Todos os arquivos alterados ficam estritamente dentro da zona `cidade:xian` (além desta evidência em `livre`).

## Comandos executados e resultados

### 1. Metas de Xi'an
- `npm run metas -- xian --eixo desafios --minimo 8`
  - Saída: `Xi'an · Beiyuanmen · desafios pedagógicos com situação: 8 / 8 ✓ bateu, pare aqui` (exit 0)
- `npm run metas -- xian`
  - `desafios pedagógicos com situação: 8 / 8` (9/13 metas batidas)
  - `já existe: xian-qingzhensi, xian-liangpi, xian-zhonglou, xian-bangmang, xian-lazi, xian-ditu, xian-jiaren, xian-meitian`

### 2. Zonas
- `npm run zonas -- --base origin/main --zona cidade:xian`
  - Saída: `dentro da zona cidade:xian (7 arquivos)` (exit 0)

### 3. Régua lexical de Xi'an
- `npm run lexico -- --cidade xian`
  - Saída: `Nada a corrigir em xian.` (exit 0)

### 4. Testes dirigidos de Xi'an
- `npx vitest run src/core/xian-desafios.test.ts src/core/xian-jiaren.test.ts src/core/xian-meitian.test.ts`
  - Resultado: **3 arquivos, 60 testes aprovados (0 falhas)**.

### 5. Verificação completa e build de produção
- `npm run check && npm run build`
  - `tsc -p .`: sem erros
  - `vitest run`: **299 arquivos aprovados (299/299)** · **5126 testes aprovados | 1 expected fail | 1 skipped (5128)**
  - `scripts/curriculo.mjs --checar`: `matriz do currículo em dia`
  - `scripts/validar-entrega.mjs`: `=== VALIDAÇÃO DE ENTREGA: PASS ===` (`Cidades validadas: 6 · Quests: 31 · Desafios: 33`; `[PASS] xian (zh)`)
  - `npm run build`: cliente gerado em 1.86s, servidor gerado em 457ms (exit 0).
