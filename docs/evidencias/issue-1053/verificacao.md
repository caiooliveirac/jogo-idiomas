# Evidência de verificação — Issue #1053 (Cairo · Shari' al-Muizz: desafios pedagógicos 6 → 8)

## Meta atingida
- Comando: `npm run metas -- cairo --eixo desafios --minimo 8`
- Resultado: `Cairo · Shari' al-Muizz · desafios pedagógicos com situação: 8 / 8 ✓ bateu, pare aqui` (código 0)
- `npm run metas -- cairo`: 9/13 metas batidas; eixo `desafios pedagógicos com situação: 8 / 8` (`cairo-fanus`, `cairo-dikka`, `cairo-roshitta`, `cairo-kora`, `cairo-balah`, `cairo-tilifon`, `cairo-dawa`, `cairo-mahatta`); sem próximo lote `cairo-desafios-*`.

## Novos desafios e storylets
| Desafio | Storylet | Modalidade | Skill principal | `exigeProducao` | Nós ancorados | Flag final |
| --- | --- | --- | --- | --- | --- | --- |
| `cairo-dawa` | `amira-dawa` | `leitura-identificar` | `leitura` | `false` | `amira_dawa`, `zeinab_dawa`, `hoda_dawa` | `dawa:hoda` |
| `cairo-mahatta` | `zeinab-mahatta` | `fala-livre` | `fala` | `true` | `zeinab_mahatta`, `omar_mahatta`, `amira_mahatta` | `mahatta:amira` |

- Equilíbrio final no Cairo: 4 `fala-livre` (`cairo-fanus`, `cairo-kora`, `cairo-balah`, `cairo-mahatta`) e 4 `leitura-identificar` (`cairo-dikka`, `cairo-roshitta`, `cairo-tilifon`, `cairo-dawa`).
- Honestidade de modalidade: `public/voz/manifest/cairo.json` possui `0` arquivos `.mp3` físicos em `public/voz/`; zero menções a `escuta` em desafios, oportunidades ou storylets.
- Zero bloqueio por nível (`bloqueadaPorNivel: false`), `v: CHALLENGE_SCHEMA`, `lang: 'arz'`, `porNivel` distinto em `A1`/`A2`/`B1` e `vocabAlvo` 100% presente em `cairo.lexicon`.

## Testes e validações
- Testes focados: `npx vitest run src/core/cairo-desafios.test.ts src/core/cairo-dawa.test.ts src/core/cairo-mahatta.test.ts src/core/cairo-fios-8-revisao.test.ts` → **4 arquivos / 113 testes verdes**.
- Verificação completa: `npm run check && npm run build` → **exit code 0** (`tsc -p .`, `vitest run`: 331 arquivos / 5904 passed, `peso`, `curriculo --checar`, `lista-alvo` A1/A2, `validar-entrega`, `escala`, `vite build` cliente em 1.78s e servidor em 496ms).
- Zona: `npm run zonas -- --base origin/main --zona cidade:cairo` → **exit code 0** (estritamente dentro de `cidade:cairo` e `livre`).
