# Evidência — Resolução do merge de publicação do PR #117 (`mission/94` ← `main` `f1a34bd`)

Verificação executada sem navegador (Node 24 + TypeScript + Vitest + Vite), zero uso de Chromium/Playwright, zero novos créditos pagos e zero chamadas a APIs pagas.

## 1. Contexto e ancestralidade real

- **HEAD de entrada (`mission/94`):** `700bc45b4eb568f0c148e7862afec7d0edd148db` (squash do PR #147 / parte `r3t1`).
- **Base fixada (`main` / `missao/base`):** `f1a34bda6171e18d86af1e8712e3d1b05fed2b71` (inclui #140 régua lexical, #141 cenas antigas com fala/reencontro, #142 bicicleta holandesa com física/estacionamento/sons e novos modos de andar, #143 enredo Freiburg cap. 1, #144 enredo Freiburg cap. 2 com relógio/capítulos e #146 prédios do cap. 2 — `Uhrmacherwerkstatt Sommer`, `Weinstube am Bächle`, `Stadtarchiv` e peças de interior).
- **Causa do conflito:** o squash do PR #147 em `mission/94` preservou o conteúdo já reconciliado sobre `f1a34bd`, mas sem o segundo pai de merge no histórico Git. Ao mesclar `f1a34bd` em `mission/94`, o ancestral comum recuou para `f64b5150cedc4564155c4664994ddbbd827fd555`, gerando 3 conflitos de 3 vias.
- **Commit de merge real:** `aa88c93f58768e4e9c0dc70b84e898ed86cb780b` (pais: `700bc45b4eb568f0c148e7862afec7d0edd148db` e `f1a34bda6171e18d86af1e8712e3d1b05fed2b71`).
- **`git merge-base --is-ancestor f1a34bda6171e18d86af1e8712e3d1b05fed2b71 HEAD`:** exit `0`.
- **`git rev-list --count HEAD..f1a34bda6171e18d86af1e8712e3d1b05fed2b71`:** `0`.
- **Missão `#93` (PR #119 — fábrica de descobertas + save v3):** não estava presente em `f1a34bd`; o save v3 (`SAVE_VERSION = 3`) com `interiors` + `orders` permanece intacto.

## 2. Conflitos resolvidos e auto-merges conferidos (preservando `main` + `mission/94`)

Inspeção linha a linha (`git diff f1a34bd 700bc45`) confirmou que os 3 arquivos em conflito e os 3 auto-mesclados (`src/content/freiburg-mapa.ts`, `src/core/validar-conteudo.ts`, `src/main.ts`) preservam integralmente `f1a34bd` somado às adaptações dos interiores de Freiburg:

| Arquivo | Tipo | Intenções preservadas |
|---|---|---|
| `src/core/game.ts` | Conflito de conteúdo | `temFlag`/`relogio`, `capituloAtual(s, npc)` e `indo(n.at)` da `main` (#144) preservados na rua; `choose()` separa `!s.interior` para `city.npcs` e marca `inpc.interaction.doneFlag` nos interiores; isolamento de `step`/`nudge`/`walkTo`/`npcPos`/`catchable`/`objectivePos`/`hint` e `travelSpeed` (`PLAYER_SPEED`) dentro dos cômodos. |
| `src/render/scene.ts` | Conflito de conteúdo | Física, pose IK, estacionamento e estilos de andar da bicicleta (#142) + novos moradores `sommer`, `lenz` e `seidel` (#144/#146) preservados sob `streetRoot`; criação lazy e visibilidade da bicicleta restritas à rua (`!entry`); `avatar.root.rotation` limpa e retorno antecipado de render para interior ativo via `createSpaceBridge`. |
| `src/ui/acoes-heroi.ts` | Conflito de conteúdo | Física da bicicleta (`passoPedal`, `rumoAte`, `alternarBicicleta`), campainha (`bSino`), som (`somBicicleta`) e estilos de andar (#142) intactos na praça; `syncSpace(g)` cancela ação/corrida/pedal na entrada em cômodo, oculta controles da praça, silencia som e preserva `estiloAndar` + bicicleta estacionada fora (`returnAt` se entrou pedalando). |
| `src/content/freiburg-mapa.ts` | Auto-merge conferido | Mapa completo ×1,5 + prédios do cap. 2 (#146: `Weinstube am Bächle`, `Stadtarchiv`, `Uhrmacherwerkstatt Sommer` e casa azul leste em `{ x: 52.5, z: -1.5 }`) + `interiors: freiburgInteriors` (portal `antiquario-weber` alinhado em `{ x: 47.2, z: -1.5 }`, a `9,0 m` da Frau Sommer). |
| `src/core/validar-conteudo.ts` | Auto-merge conferido | `RELOGIO_FLAGS` e validação de `npc.capitulos` (#144) + `validateInteriorDef` e validação `interior-order-link` via `options.orders`. |
| `src/main.ts` | Auto-merge conferido | Integração da bicicleta (`!acoesH.pilotando()` e campainha no `Espaço` ao pedalar na rua) + `interiorCtrl`, `interiorHost`, `routeToStreetPoint`, ocultação de `stationPanel` em interiores e persistência `saved.interiors?.[cityId]`. |

## 3. Paridade com `main` (`f1a34bd`) e gates executados

| Verificação | Comando | Resultado |
|---|---|---|
| Paridade exclusiva com `main` | `git diff --exit-code f1a34bda6171e18d86af1e8712e3d1b05fed2b71 HEAD -- public/ src/content/freiburg.ts src/content/freiburg-moradores.ts src/content/freiburg-cap2.ts src/content/elenco.ts src/content/rpg.ts src/core/lexico.ts src/core/lexico.test.ts src/core/pedal.ts src/core/pedal.test.ts src/core/relogio.ts src/core/acao.ts src/core/acao.test.ts src/core/ronda.ts src/core/ronda.test.ts src/core/moradores.test.ts src/render/bicicleta.ts src/render/bicicleta.test.ts src/render/proporcao.test.ts src/render/elenco.test.ts src/render/marcos.test.ts src/ui/som-bicicleta.ts scripts/lexico.mjs scripts/dados/ .claude/ package.json` | **PASS** (exit `0`, zero divergências) |
| Check completo | `npm run check` | **PASS** (`tsc -p .` 0 erros · Vitest **43 arquivos / 452 testes / 0 falhas** · `peso.mjs` `6127 B ≈ 1751 tokens` · `validar-entrega.mjs` PASS com 2 cidades, 1 quest, 5 desafios, 2 encomendas, 0 referências a APIs pagas em 112 arquivos e 47 links relativos sem quebra · `escala.mjs` todas as métricas OK) |
| Circuitos internos 30 Hz (sem WebGL) | `src/render/interior.test.ts` (em `vitest run`) | **PASS** — `padaria-hug` 1280×720 (`maxCamStep=0.316`, `maxCamTurn=0.122`, `maxHidden=0`), 390×844 (`0.357`, `0.120`, `0`); `antiquario-weber` 1280×720 (`0.278`, `0.120`, `0`), 390×844 (`0.318`, `0.120`, `0`); `outOfBounds=false`, `hitCeiling=false`, `blocked=false` |
| Núcleo 300 ticks (sem WebGL) | `src/ui/interior.test.ts` (em `vitest run`) | **PASS** (`9.402 ms`, sem vazamento de estado) |
| Build de produção | `npm run build` | **PASS** (`vite build` 77 módulos em 502 ms + `dist/escala.json`) |
| Auditoria pedagógica | `npm run turista` | **PASS** (`45 execuções · 39 ok · 6 observacao-editorial · 0 regressao`) |
| Régua lexical | `npm run lexico` | **PASS** (`Nós novos: dentro da régua.`) |
