# Evidência — Issue #1038 (Cairo · Shari' al-Muizz: desafios pedagógicos 2 → 4)

Data: 2026-12-10
Branch: `agente/1038-agente-cairo-shari-al-muizz-desafios-ped`
Zona: `cidade:cairo`

## 1. Meta da cidade (`npm run metas -- cairo --eixo desafios --minimo 4`)

```text
Cairo · Shari' al-Muizz · desafios pedagógicos com situação: 4 / 4 ✓ bateu, pare aqui
```

Resumo de `npm run metas -- cairo`:
- `desafios pedagógicos com situação`: **4 / 8** (`cairo-fanus`, `cairo-dikka`, `cairo-roshitta`, `cairo-kora`)
- `missões (fios do caderno)`: **8 / 8** (`fanus`, `dikka`, `roshitta`, `kora`, `balah`, `tilifon`, `dawa`, `mahatta`)
- Próximo lote sugerido pela fila: `cairo-desafios-6 [mission, grupo cairo:gente]`

## 2. Cobertura dos 4 desafios do Cairo

| Desafio | Storylet | NPC de entrada | Nós ancorados | Modalidade / Skill | `exigeProducao` | `escuta` |
| --- | --- | --- | --- | --- | --- | --- |
| `cairo-fanus` | `amira-fanus` | `amira` | `amira_fanus`, `hoda_fanus`, `omar_fanus` | `fala-livre` / `fala` | `true` | `0` |
| `cairo-dikka` | `hoda-dikka` | `hoda` | `hoda_dikka`, `omar_dikka`, `amira_dikka` | `leitura-identificar` / `leitura` | `false` | `0` |
| `cairo-roshitta` | `zeinab-roshitta` | `zeinab` | `zeinab_roshitta`, `hoda_roshitta`, `amira_roshitta` | `leitura-identificar` / `leitura` | `false` | `0` |
| `cairo-kora` | `omar-kora` | `omar` | `omar_kora`, `zeinab_kora`, `hoda_kora` | `fala-livre` / `fala` | `true` | `0` |

- Honestidade de modalidade: `0` arquivos `.mp3` físicos do Cairo em `public/voz/`; nenhum desafio ou storylet declara `escuta`.
- `bloqueadaPorNivel: false` em todas as 4 quests (`QUESTS_CAIRO`).
- `vocabAlvo` validado integralmente contra `cairo.lexicon`; todos os 12 nós validados contra `CURRICULOS.arz` em A1/A2/B1.

## 3. Verificações executadas

### Suíte direcionada do Cairo
Comando:
```bash
npx vitest run src/core/cairo-desafios.test.ts src/core/cairo-roshitta.test.ts src/core/cairo-kora.test.ts src/core/cairo-balah.test.ts src/core/cairo-tilifon.test.ts src/core/cairo-dawa.test.ts src/core/cairo-mahatta.test.ts src/core/cairo-fios-6-revisao.test.ts src/core/cairo-fios-8-revisao.test.ts
```
Resultado: `9 passed (9)` · `274 passed (274)` (19.65s).

### Verificação completa e build (`npm run check && npm run build`)
- `vozes --juntar`: `8341 clipes de 6 cidades → public/voz/manifest.json`
- `assets-mobile --indice`: `160 ativos (128 modelos + 0 texturas mobile)`
- `tsc -p .`: 0 erros
- `vitest run`: `Test Files 329 passed (329)` · `Tests 5884 passed | 1 expected fail | 3 skipped (5888)`
- `peso`: OK (`peso fixo por sessão: 7236 B ≈ 2067 tokens`)
- `curriculo --checar`: `matriz do currículo em dia`
- `lista-alvo` (A1 e A2): `em dia`
- `validar-entrega`: `PASS` (`Cidades validadas: 6 · Quests: 43 · Desafios: 45`, `cairo (arz): 0/876 MP3`)
- `escala`: 100% OK
- `npm run build`: cliente (`built in 1.55s`) + servidor SSR (`built in 495ms`)
