# Evidência — Issue #1048 (Cairo · Shari' al-Muizz: desafios pedagógicos 4 → 6)

Data: 2026-12-10
Branch: `agente/1048-agente-cairo-shari-al-muizz-desafios-ped`
Zona: `cidade:cairo`

## 1. Meta da cidade (`npm run metas -- cairo --eixo desafios --minimo 6`)

```text
Cairo · Shari' al-Muizz · desafios pedagógicos com situação: 6 / 6 ✓ bateu, pare aqui
```

Resumo de `npm run metas -- cairo`:
- `desafios pedagógicos com situação`: **6 / 8** (`cairo-fanus`, `cairo-dikka`, `cairo-roshitta`, `cairo-kora`, `cairo-balah`, `cairo-tilifon`)
- `missões (fios do caderno)`: **8 / 8** (`fanus`, `dikka`, `roshitta`, `kora`, `balah`, `tilifon`, `dawa`, `mahatta`)
- Próximo lote sugerido pela fila: `cairo-desafios-8 [mission, grupo cairo:gente]`

## 2. Cobertura dos 6 desafios do Cairo

| Desafio | Storylet | NPC de entrada | Nós ancorados | Modalidade / Skill | `exigeProducao` | `escuta` |
| --- | --- | --- | --- | --- | --- | --- |
| `cairo-fanus` | `amira-fanus` | `amira` | `amira_fanus`, `hoda_fanus`, `omar_fanus` | `fala-livre` / `fala` | `true` | `0` |
| `cairo-dikka` | `hoda-dikka` | `hoda` | `hoda_dikka`, `omar_dikka`, `amira_dikka` | `leitura-identificar` / `leitura` | `false` | `0` |
| `cairo-roshitta` | `zeinab-roshitta` | `zeinab` | `zeinab_roshitta`, `hoda_roshitta`, `amira_roshitta` | `leitura-identificar` / `leitura` | `false` | `0` |
| `cairo-kora` | `omar-kora` | `omar` | `omar_kora`, `zeinab_kora`, `hoda_kora` | `fala-livre` / `fala` | `true` | `0` |
| `cairo-balah` | `zeinab-balah` | `zeinab` | `zeinab_balah`, `amira_balah`, `omar_balah` | `fala-livre` / `fala` | `true` | `0` |
| `cairo-tilifon` | `omar-tilifon` | `omar` | `omar_tilifon`, `zeinab_tilifon`, `hoda_tilifon` | `leitura-identificar` / `leitura` | `false` | `0` |

- Honestidade de modalidade: `0` arquivos `.mp3` físicos do Cairo em `public/voz/`; nenhum desafio ou storylet declara `escuta`.
- `bloqueadaPorNivel: false` em todas as 6 quests (`QUESTS_CAIRO`).
- `vocabAlvo` validado integralmente contra `cairo.lexicon`; todos os 18 nós validados contra `CURRICULOS.arz` em A1/A2/B1.
- Remoção das cópias literais de `de` nas `producoes` de escolhas erradas e de curiosidade em `src/content/cairo-balah.ts` e `src/content/cairo-tilifon.ts` para atender à regra `production-copy` de `validateStoryletWorld` em nós pertencentes a storylets.

## 3. Verificações executadas

### Suíte direcionada do Cairo
Comandos:
```bash
npx vitest run src/core/cairo-desafios.test.ts src/core/cairo-balah.test.ts src/core/cairo-tilifon.test.ts src/core/cairo-fios-6-revisao.test.ts src/core/cairo-fios-8-revisao.test.ts src/core/cairo-dawa.test.ts src/core/cairo-mahatta.test.ts
npx vitest run src/core/cairo-desafios.test.ts
```
Resultado: todos os 7 arquivos verdes (`6 passed` em `cairo-desafios.test.ts` após isolar os estados de `zeinab` e `omar` no teste do lote 3; `27` + `27` + `53` + `53` + `27` + `27` nos demais).

### Verificação completa e build (`npm run check && npm run build`)
- `vozes --juntar`: `8341 clipes de 6 cidades → public/voz/manifest.json`
- `assets-mobile --indice`: `160 ativos (128 modelos + 0 texturas mobile)`
- `tsc -p .`: 0 erros
- `vitest run`: `Test Files 330 passed (330)` · `Tests 5896 passed | 1 expected fail | 3 skipped (5900)`
- `peso`: OK (`peso fixo por sessão: 7236 B ≈ 2067 tokens`)
- `curriculo --checar`: `matriz do currículo em dia`
- `lista-alvo` (A1 e A2): `em dia`
- `validar-entrega`: `PASS` (`Cidades validadas: 6 · Quests: 45 · Desafios: 47`, `cairo (arz): 0/876 MP3`)
- `escala`: OK
- `npm run build`: cliente (`built in 1.47s`) + servidor SSR (`built in 474ms`)
