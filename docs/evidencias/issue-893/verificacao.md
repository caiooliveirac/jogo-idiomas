# Evidências — Issue #893 (`Strasbourg · Place de la Cathédrale: desafios pedagógicos com situação 5 → 7`)

## Metas (`npm run metas -- strasbourg` e `--minimo 7`)

- `npm run metas -- strasbourg --eixo desafios --minimo 7` → **exit 0**:
  `Strasbourg · Place de la Cathédrale · desafios pedagógicos com situação: 7 / 7 ✓ bateu, pare aqui`
- `npm run metas -- strasbourg`:
  - `desafios pedagógicos com situação`: **7 / 8** (`banca-roux`, `strasbourg-henri-livro`, `strasbourg-camille-gare`, `strasbourg-theo-musica`, `strasbourg-mathis-winstub`, `strasbourg-bastien-frontiere`, `strasbourg-theo-bis`)
  - `moradores com corpo do elenco`: **10 / 10** (inalterado)
  - `moradores na conversa livre`: **6 / 6** (inalterado)
  - `missões (fios do caderno)`: **13 / 8** (inalterado)
  - Próximo lote sugerido automaticamente pela fila: `strasbourg-desafios-8`

## Testes e build

- `npx vitest run src/core/strasbourg-desafios.test.ts src/core/mundo-integridade.test.ts src/core/world.test.ts src/core/strasbourg-portabilidade.test.ts src/core/strasbourg-praca.test.ts src/core/strasbourg-moradores.test.ts` → **6 files passed, 100 tests passed**
- `npm run check && npm run build` → **exit 0**:
  - `tsc -p .`: 0 erros
  - `vitest run`: **289 passed (289)** · **4916 passed | 1 expected fail | 1 skipped (4918)**
  - `scripts/peso.mjs`, `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs de --checar`, `scripts/lista-alvo.mjs de --nivel A2 --checar`, `scripts/validar-entrega.mjs`, `scripts/escala.mjs`: todos verdes (`VALIDAÇÃO DE ENTREGA: PASS`, `Cidades validadas: 6 · Quests: 24 · Desafios: 26`)
  - `vite build` (cliente): built in 1.53s
  - `vite build -c server/vite.config.ts` (servidor): built in 555ms

## Cobertura dos 2 novos desafios entregues (5 → 7)

| Desafio (`ChallengeDef`) | Storylet (`strasbourg-storylets.json`) | Modalidade / Skill principal | Escuta? | Nós ancorados (A1/A2/B1) | `fimFlags` |
| --- | --- | --- | --- | --- | --- |
| `strasbourg-mathis-winstub` | `mathis-winstub` (`npcId: mathis`) | `fala-livre` / `fala` (`exigeProducao: true`) | Não (0) | `mathis_winstub` | `mathis:winstub` |
| `strasbourg-bastien-frontiere` | `bastien-frontiere` (`npcId: bastien`) | `leitura-identificar` / `leitura` (`exigeProducao: false`) | Não (0) | `bastien_ecole`, `bastien_frontiere` | `bastien:frontiere` |

## Zonas (`npm run zonas -- --base origin/main --zona cidade:strasbourg`)

```text
fora da zona cidade:strasbourg:
  motor: src/core/world.test.ts
```

Todos os arquivos de conteúdo e o teste dedicado da missão (`src/content/data/strasbourg-storylets.json`, `src/core/strasbourg-desafios.test.ts`) estão em `cidade:strasbourg`, e `docs/evidencias/issue-893/verificacao.md` está em `livre`. O único arquivo fora de `cidade:strasbourg` é uma alteração mínima de 1 linha em `src/core/world.test.ts` (`expect(sx.desafios).toBe(5)` → `expect(sx.desafios).toBeGreaterThanOrEqual(7)`, seguindo o mesmo padrão já usado para Freiburg na linha 335 desse arquivo), indispensável porque a contagem anterior de desafios de Strasbourg estava fixada em `5` e quebrava o `npm run check`.
