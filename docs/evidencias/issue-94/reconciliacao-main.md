# Evidência — Reconciliação de `mission/94` com `origin/main` (Issue #128 / Parte r2t1)

Verificação executada sem navegador (Node 24 + TypeScript + Vitest + Vite), zero créditos pagos, zero referências a APIs pagas e sem rebase nem force-push.

## 1. Merge real registrado

- **Branch base:** `mission/94` (`9f0d671`)
- **`origin/main` mesclada:** `9346802c941d8110405203f12e1b007d2819e7e4` (`git fetch origin && git merge --no-ff origin/main`)
- **Commit de merge:** `668d370` (`git merge-base --is-ancestor origin/main HEAD` → exit `0`)
- **PRs trazidos da `origin/main`:**
  1. `c52364a` — PR #123: moradores da fila com escala, 38 animações novas, comportamento próprio e ronda (`ronda.ts`, Mia, Hoffmann, Yilmaz, Meier, Joris).
  2. `cf64f49` — PR #124: Freiburg em proporção real ×1,5 (`escala: 1.5`, mapa e encomendas escalados, `proporcao.test.ts`).
  3. `be0a3b0` — PR #125: modelos dos moradores da fila (Tripo/Mixamo e acervo) + `public/modelos/CREDITOS.md`.
  4. `9346802` — PR #127: Lena Vogt no estilo diorama (Tripo + Mixamo) e atualização do teste da coluna em `src/render/elenco.test.ts`.
- **Estado da missão `#93` (PR #119 — fábrica de descobertas + save v3):** **não estava presente** na `origin/main` no momento do `git fetch origin` (`9346802`). O save v3 (`SAVE_VERSION = 3`) permanece intacto e retrocompatível com saves v1/v2/v3 e `interiors`.

## 2. Conflitos e reconciliações semânticas

| Arquivo | Tipo | Resolução aplicada |
|---|---|---|
| `src/content/freiburg-mapa.ts` | Conflito direto | Preservado integralmente o mapa ×1,5 da `main` (`escala: 1.5`, bounds, caixas, mosaicos, canais, enfeites, âncoras, rótulos e `stations` em `{ x: -47.25, z: 7.5 }`), mantendo `import { freiburgInteriors } from './interiores.ts'` e `interiors: freiburgInteriors`. |
| `src/core/map.ts` | Auto-merge conferido | Mantidos juntos `escala?: number` (da `main`) e `interiors?: InteriorDef[]`, `extraSolids?: Solid[]` e `walkBarriers` com `extraSolids` (da `mission/94`). |
| `src/render/scene.ts` | Conflito direto | Preservados todos os acréscimos do PR #123 (`State as GameState`, `ronda`, `moradorParado`, `estadoAtual`, lookup `(elenco as Record<string, Papel>)[n.id] ?? Object.values(elenco).find(e => e.modelo === n.modelo)` e `if (!n.def.work) { moradorParado(n, dt); continue }`) junto à arquitetura isolada da `mission/94` (`streetRoot`, `createSpaceBridge`, `interiorEntranceMarker`, `textSign` resiliente sem DOM, `player`/`avatar`/`ring` diretos em `scene` e retorno antecipado quando `entry` está ativo). Todos os NPCs da rua (inclusive Mia, Hoffmann, Yilmaz, Meier e Joris em ronda) entram exclusivamente em `streetRoot`. |
| `src/render/interior.ts` | Impacto semântico (#123) | Aplicado o mesmo lookup `(elenco as Record<string, Papel>)[n.id] ?? Object.values(elenco).find(e => e.modelo === n.modelo)` na montagem de NPCs internos para coerência com o PR #123. |
| `src/content/interiores.ts` | Impacto crítico da escala ×1,5 (#124) | Mantidas inalteradas as dimensões internas em escala humana real (`padaria-hug` 8,0×6,4×3,4 m e `antiquario-weber` 6,4×5,6×3,2 m); realinhados apenas os portais na rua (`portal.at` e `portal.returnAt`) às fachadas ×1,5. |
| `src/core/interiores.test.ts` | Testes pré-×1,5 | Atualizada a busca de `eastHouse` para `{ x: 52.5, z: -6 }`, `returnAt` literais para `padariaHugInterior.portal.returnAt`, coordenadas bloqueadas do Münster para `{ x: 3, z: -12 }`, alvo de afastamento de `closedNear` para `{ x: -6, z: 12 }` e adicionada validação explícita do alinhamento do vestíbulo da `Bäckerei Hug` ×1,5. |
| `src/ui/interior.test.ts` | Testes pré-×1,5 | Coordenadas literais dos pontos externos de encomenda substituídas por leitura dinâmica de `orderById('hug-padaria')!.cluePoint.at` e `orderById('weber-alsacia')!.cluePoint.at`. |
| `src/render/interior.test.ts` | Regressão de isolamento | Estendido o teste de isolamento de `streetRoot` para cravar também `moradorParado`, `ronda`, retorno antecipado de `if (entry)` antes da rotina da rua e o lookup de `papel` por `n.id` em `scene.ts` e `interior.ts`. |

## 3. Alinhamento dos portais na escala ×1,5

As dimensões internas dos cômodos permanecem na escala humana real (`escala.limites`); apenas os portais externos foram reposicionados para as fachadas ×1,5:

| Interior | Fachada na rua ×1,5 | `portal.at` (antes → depois) | `portal.returnAt` (antes → depois) | Distância à encomenda externa |
|---|---|---|---|---|
| `padaria-hug` (`Bäckerei Hug`) | Caixa `{ x: -6, z: 27, w: 15, d: 9 }`, fachada norte `z = 22.5`, vestíbulo `z ∈ [22.5, 24.35]`, mosaico brezel `(-6, 21.6)` | `(-4.0, 15.6)` → **`(-6.0, 23.1)`** | `(-4.0, 14.3)` → **`(-6.0, 21.8)`** | `6,98 m` de `hug-padaria.json` `(-12.3, 20.1)` |
| `antiquario-weber` (`Antiquariat Weber`) | Prédio leste `{ x: 52.5, z: -6, w: 9, d: 18 }`, fachada oeste `x = 48.0` (casario pintado intacto) | `(31.2, -4.0)` → **`(47.2, -6.0)`** | `(30.6, -4.0)` → **`(46.6, -6.0)`** | `11,20 m` de `weber-alsacia.json` `(36, -6)` |

## 4. Comandos executados e resultados

| Verificação | Comando | Resultado |
|---|---|---|
| Ancestralidade do merge | `git merge-base --is-ancestor origin/main HEAD` | **PASS** (exit `0`, ancestral `9346802`) |
| TypeScript | `tsc -p .` | **PASS** (0 erros) |
| Suíte de testes | `vitest run` (via `npm run check`) | **PASS** — **36 arquivos · 404 testes aprovados · 0 falhas** (`interiores.test.ts` 12/12, `ui/interior.test.ts` 14/14, `render/interior.test.ts` 13/13, `proporcao.test.ts` 3/3, `ronda.test.ts` 3/3, `elenco.test.ts` 15/15, `casario.test.ts` 5/5 + 3/3, `validar-conteudo.test.ts` 20/20, `encomendas-hug.test.ts` 11/11, `encomendas.test.ts` 13/13) |
| Peso de contexto | `node scripts/peso.mjs` | **PASS** (`5099 B ≈ 1457 tokens`) |
| Validação de entrega | `node scripts/validar-entrega.mjs` | **PASS** (2 cidades, 2 encomendas, 0 referências a APIs pagas em 96 arquivos de `src/`, 47 links verificados com 0 quebrados) |
| Calibração 3D e escala | `node scripts/escala.mjs` | **PASS** (todas as métricas de rua, fachada, porta, órbita e circuito 30 Hz em `1280×720` e `390×844` dentro de `escala.limites`) |
| Build de produção | `npm run build` | **PASS** (`vite build` · 69 módulos + `dist/escala.json`) |
| Auditoria pedagógica | `npm run turista` | **PASS** (`21 execuções · 15 ok · 6 observacao-editorial · 0 regressao`) |

## 5. O que o dono deve validar jogando no preview

Link de preview: `https://idiomas.mnrs.com.br/jogo-preview/mission-94/`

1. **Entrada e saída nas fachadas ×1,5:** caminhar até o vestíbulo da **Bäckerei Hug** (sobre o mosaico de brezel) e até a placa de madeira do **Antiquariat Weber** na fachada leste; confirmar alinhamento visual dos portais, entrada limpa, iluminação interna em escala humana e retorno sem colisão nem disparo acidental da Frau Hug da rua.
2. **Isolamento de moradores e ronda da praça:** observar Mia, Hoffmann, Yilmaz, Meier, Joris em ronda e a nova Lena diorama (Tripo) na Münsterplatz ×1,5, entrar em qualquer um dos dois interiores e confirmar que nenhum morador/ronda nem rótulo da praça vaza para dentro do cômodo.
3. **Persistência save v3:** salvar/recarregar dentro da padaria ou do antiquário após inspecionar uma fixture (forno/quadro ou gravuras/Bestellbuch) e confirmar retomada no cômodo, preservação de `visited`/`inspected` e retorno à praça via "Nova visita".
