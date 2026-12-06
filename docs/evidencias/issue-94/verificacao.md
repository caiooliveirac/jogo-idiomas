# Evidências — Missão #94 (Interiores funcionais de Freiburg — merge com `main` e integração real `t1` + `t2` + `t3`)

Verificação executada sem navegador (Node 24 + TypeScript + Vitest + Vite) sobre `mission/94` após o merge com `main` (`0a94c9d`) e o alinhamento de integração entre `src/content/interiores.ts`, `src/core/interiores.ts`, `src/render/interior.ts`, `src/render/scene.ts` e `src/ui/interior.ts`. Zero uso de Chromium/Playwright, zero novos assets pagos e zero chamadas a APIs pagas.

## 1. Resolução de conflito com `main` (`0a94c9d`)

| Arquivo | Conflito / impacto | Resolução preservando as duas intenções |
|---|---|---|
| `src/core/map.ts` | Campos de `MapData` (`interiors`/`extraSolids` vs. `canais`/`enfeites`) | Mantidos todos os campos em `MapData` (`canais`, `enfeites`, `interiors`, `extraSolids`), `Box.frente`/`Box.kit` e `walkBarriers` com `extraSolids`. |
| `src/render/scene.ts` | `waterStrip` (novo Bächle da `main` vs. `parent`), `marcos` sem `name` (barracas `mercado1..6`) e novos `canais`/`enfeites` com `scene.add` | Preservado o Bächle novo, o suporte a barracas sem `name`, os canais da Fischerau e os enfeites pintados — todos roteados para `streetRoot` (`parent.add` / `streetRoot.add`). Apenas `streetRoot`, `player`, `a.root` e `ring` permanecem diretos em `scene` (verificado por teste). |
| `src/content/interiores.ts` + `src/core/interiores.test.ts` | Prédio leste movido de `x = 31` para `x = 35` em `b6dfc46` (fachada oeste agora em `x = 32`) | Portal do `antiquario-weber` realinhado para `at: { x: 31.2, z: -4.0 }` e `returnAt: { x: 30.6, z: -4.0 }` (0,8 m e 1,4 m à frente da nova fachada oeste, preservando intacto o casario pintado e a 7,2 m do ponto externo de `weber-alsacia`). |

## 2. Alinhamento de integração real `t1 ↔ t2` (`src/render/interior.ts`)

Corrigidos desalinhamentos entre o schema canônico de `src/content/interiores.ts` (`t1`) e os adaptadores de `src/render/interior.ts` (`t2`), validados diretamente via `extractMapInteriors(freiburgMapa)`:

- **Portas, spawns e fachadas:** `normalizeInteriorDef` passa a ler `exit.facing`, `exit.spawnAt`, `exit.spawnHeading`, `portal.facing` e `portal.plaque` (corrigindo porta norte da `padaria-hug`, porta oeste do `antiquario-weber`, direção inicial da câmera e orientação oeste da placa externa de Weber).
- **Rotina e gestos da Frau Hug:** `normalizeNpc` preserva `npc.work` como objeto (`InteriorNpcWorkConfig` com `axis`, `span`, `places`, `facingNegative`, `facingPositive`), e `buildInteriorScene` sincroniza posição 3D, orientação e `lugar` (`estante` → `arrumar`, `balcao` → `cobrar`/`ocioso`/`cintura`) exatamente com `interiorNpcPosition` do núcleo.
- **Tema e colisão de fixtures:** `resolveInteriorTheme` lê `floorStyle`, `backdropHex`, `ambientHex`, `keyHex` e `cameraDistancePortrait`; `normalizeFixture` lê `solid` (booleano) para `collides`, `sign` para texto e `rotationY` para `facing`.

## 3. Comandos e resultados

| Verificação | Comando | Resultado |
|---|---|---|
| TypeScript | `tsc -p .` | **PASS** (0 erros) |
| Testes unitários e integração | `vitest run` | **PASS** — **33 arquivos · 387 testes aprovados · 0 falhas** (`src/render/interior.test.ts` 13/13, `src/core/interiores.test.ts` 12/12, `src/ui/interior.test.ts` 14/14, `src/core/casario.test.ts` 5/5, `src/render/marcos.test.ts` 3/3, `src/render/elenco.test.ts` 7/7, `src/core/comportamento.test.ts` 6/6, `src/core/validar-conteudo.test.ts` 20/20) |
| Peso de contexto | `node scripts/peso.mjs` | **PASS** (`3848 B ≈ 1099 tokens`) |
| Validação de entrega | `node scripts/validar-entrega.mjs` | **PASS** (2 cidades, 2 encomendas, 0 referências a APIs pagas em 91 arquivos de `src/`, 47 links verificados com 0 quebrados) |
| Calibração 3D e escala | `node scripts/escala.mjs` | **PASS** (todas as métricas de rua, fachada, porta, órbita e circuito 30 Hz em `1280×720` e `390×844` dentro de `escala.limites`) |
| Build de produção | `npm run build` | **PASS** (`vite build` em 526 ms · 68 módulos + `dist/escala.json`) |
| Auditoria pedagógica (turista) | `npm run turista` | **PASS** (21 execuções · 15 `ok` · 6 `observacao-editorial` · **0 regressões**) |

## 4. Limites da verificação sem navegador

- Medições cobrem geometria, colisão, câmera, rotina da Frau Hug, persistência v3, isolamento de `streetRoot`, orçamento de malhas e integridade de contratos sem abrir Chromium/Playwright.
- Contraste visual das texturas procedurais, sensação de entrada/saída, legibilidade no celular e FPS em aparelho físico dependem do playtest humano no link de preview.
