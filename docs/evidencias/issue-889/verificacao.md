# Evidências — Issue #889 (`Xi'an · Beiyuanmen: desafios pedagógicos com situação 0 → 2`)

## Metas (`npm run metas -- xian` e `--minimo 2`)

- `npm run metas -- xian --eixo desafios --minimo 2` → **exit 0**:
  `Xi'an · Beiyuanmen · desafios pedagógicos com situação: 2 / 2 ✓ bateu, pare aqui`
- `npm run metas -- xian`:
  - `desafios pedagógicos com situação`: **2 / 8** (`xian-qingzhensi`, `xian-liangpi`)
  - `missões (fios do caderno)`: **8 / 8** (inalterado)
  - `moradores com corpo do elenco`: **10 / 10** (inalterado)
  - Próximo lote sugerido automaticamente pela fila: `xian-desafios-4`

## Testes e build

- `npx vitest run src/core/xian-desafios.test.ts` → **1 file passed, 6 tests passed**
- `npx vitest run src/core/mundo-integridade.test.ts src/core/xian-conteudo.test.ts src/core/xian-qingzhensi.test.ts src/core/xian-liangpi.test.ts src/core/xian-fios-8-revisao.test.ts` → **5 files passed, 149 tests passed**
- `npm run check && npm run build` → **exit 0**:
  - `tsc -p .`: 0 erros
  - `vitest run`: **287 passed (287)** · **4877 passed | 1 expected fail | 1 skipped (4879)**
  - `scripts/peso.mjs`, `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs`, `scripts/validar-entrega.mjs`, `scripts/escala.mjs`: todos verdes
  - `vite build` (cliente): built in 1.34s
  - `vite build -c server/vite.config.ts` (servidor): built in 409ms

## Cobertura dos 2 desafios entregues

| Desafio (`ChallengeDef`) | Storylet (`xian-storylets.json`) | Modalidade / Skill principal | Escuta? | Nós ancorados (A1/A2/B1) | `fimFlags` |
| --- | --- | --- | --- | --- | --- |
| `xian-qingzhensi` | `aqiang-qingzhensi` (`npcId: aqiang`) | `leitura-identificar` / `leitura` | Não (0) | `aqiang_qingzhensi`, `hejie_qingzhensi`, `liushifu_qingzhensi` | `qingzhensi:liushifu` |
| `xian-liangpi` | `sujing-liangpi` (`npcId: sujing`) | `fala-livre` / `fala` (`exigeProducao: true`) | Não (0) | `sujing_liangpi`, `laozhou_liangpi`, `fangli_liangpi` | `liangpi:fangli` |
