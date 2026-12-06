# Evidência — Resolução do merge de publicação do PR #117 (`mission/94` ← `main` `f64b515`)

Verificação executada sem navegador (Node 24 + TypeScript + Vitest + Vite), zero uso de Chromium/Playwright, zero novos créditos pagos e zero chamadas a APIs pagas.

## 1. Contexto e ancestralidade real

- **HEAD de entrada (`mission/94`):** `738c45a5f7ec4c03fa3174664654db6775cdc11b` (squash do PR #139 / revisão `r2t2`).
- **Base fixada (`main` / `missao/base`):** `f64b5150cedc4564155c4664994ddbbd827fd555` (inclui #123 moradores/ronda, #124 escala ×1,5, #125/#127/#129 elenco/modelos definitivos, #131 skill `jogo-pronto`, #137 ações do herói/bicicleta).
- **Causa do conflito:** o squash do PR #139 em `mission/94` preservou o conteúdo já reconciliado sobre `f64b515`, mas sem o segundo pai de merge no histórico Git. Ao mesclar `f64b515` em `mission/94`, o ancestral comum recuou para `c5ac00f`, gerando 5 conflitos de 3 vias.
- **Commit de merge real:** `9e12564e8f56b40fc1a3bb0d025670bb4ebed9db` (pais: `738c45a5f7ec4c03fa3174664654db6775cdc11b` e `f64b5150cedc4564155c4664994ddbbd827fd555`).
- **`git merge-base --is-ancestor f64b5150cedc4564155c4664994ddbbd827fd555 HEAD`:** exit `0`.
- **`git rev-list --count HEAD..f64b5150cedc4564155c4664994ddbbd827fd555`:** `0`.

## 2. Conflitos resolvidos (preservando `main` + `mission/94`)

Inspeção linha a linha (`git diff f64b515 738c45a`) confirmou que os 5 arquivos em conflito e os 2 auto-mesclados (`index.html`, `src/core/map.ts`) já contêm integralmente `f64b515` somado às adaptações dos interiores:

| Arquivo | Tipo de conflito | Intenções preservadas |
|---|---|---|
| `src/content/freiburg-mapa.ts` | content | Mapa completo ×1,5 da `main` (`escala: 1.5`, `stations` em `(-47.25, 7.5)`) + `interiors: freiburgInteriors`. |
| `src/core/game.ts` | content | `travelSpeed` com `s.ritmo` do #137 na rua + `if (s.interior) return PLAYER_SPEED` nos interiores. |
| `src/main.ts` | content | Teclas `E`/Espaço com prioridade na rua (`barco → portal → encomenda → pular` + `acoesH.tecla`) e ações internas + guarda `!e.repeat`. |
| `src/render/scene.ts` | content | Elenco definitivo, `ronda`, `moradorParado`, bicicleta e estilos de andar do #137 + `streetRoot` (isolando NPCs da rua e bicicleta), `createSpaceBridge` e retorno antecipado de render para interior ativo. |
| `src/ui/acoes-heroi.ts` | add/add | Controles de correr, pular, rolar, bicicleta e gestos do #137 intactos na rua + `syncSpace` desativando/ocultando ações de praça dentro dos interiores. |

## 3. Paridade com `main` e gates executados

| Verificação | Comando | Resultado |
|---|---|---|
| Paridade de assets, elenco, ações e testes da `main` | `git diff --exit-code f64b515 HEAD -- public/ src/content/elenco.ts src/content/freiburg.ts src/core/acao.ts src/core/acao.test.ts src/core/ronda.ts src/core/ronda.test.ts src/render/bicicleta.ts src/render/bicicleta.test.ts src/render/proporcao.test.ts src/render/elenco.test.ts .claude/` | **PASS** (exit `0`, zero divergências) |
| Check completo | `npm run check` | **PASS** (`tsc` 0 erros · Vitest **40 arquivos / 426 testes / 0 falhas** · `peso.mjs` `5894 B ≈ 1684 tokens` · `validar-entrega.mjs` PASS com 0 referências a APIs pagas em 103 arquivos e 47 links sem quebra · `escala.mjs` todas as métricas OK) |
| Circuitos internos 30 Hz (sem WebGL) | `src/render/interior.test.ts` (em `vitest run`) | **PASS** — `padaria-hug` 1280×720 (`maxCamStep=0.316`, `maxCamTurn=0.122`, `maxHidden=0`), 390×844 (`0.357`, `0.120`, `0`); `antiquario-weber` 1280×720 (`0.278`, `0.120`, `0`), 390×844 (`0.318`, `0.120`, `0`); `outOfBounds=false`, `hitCeiling=false`, `blocked=false` |
| Núcleo 300 ticks (sem WebGL) | `src/ui/interior.test.ts` (em `vitest run`) | **PASS** (`5.602 ms`, sem vazamento de estado) |
| Build de produção | `npm run build` | **PASS** (`vite build` em 354 ms · 72 módulos + `dist/escala.json`) |
| Auditoria pedagógica | `npm run turista` | **PASS** (`21 execuções · 15 ok · 6 observacao-editorial · 0 regressao`) |
