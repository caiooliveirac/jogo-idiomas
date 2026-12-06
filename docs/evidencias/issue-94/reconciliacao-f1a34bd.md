# Evidência — Reconciliação de `mission/94` com `origin/main` `f1a34bd` (Issue #145 / Parte r3t1)

Verificação executada sem navegador (Node 24 + TypeScript + Vitest + Vite), zero créditos pagos, zero referências a APIs pagas, sem rebase e sem force-push.

## 1. Merge real registrado

- **Base anterior da `mission/94`:** `25cb85cfa072dd4d5da760cf0436dc9eaa4950a8` (último merge-base com `main`: `f64b5150cedc4564155c4664994ddbbd827fd555`)
- **`origin/main` mesclada:** `f1a34bda6171e18d86af1e8712e3d1b05fed2b71` (via dois merges reais `--no-ff`, primeiro sobre `7f7f75d` e depois incorporando `f1a34bd` assim que entrou na `origin/main` no fetch pós-testes)
- **Commits de merge:**
  - `2360af3` — merge `--no-ff` de `7f7f75d` (PRs #140–#144)
  - `ce0805d` — merge `--no-ff` de `f1a34bd` (PR #146)
- **PRs trazidos da `origin/main`:**
  1. `893cc29` — **#140**: régua de aquisição (`src/core/lexico.ts`, `lexico.test.ts`, `scripts/lexico.mjs`, `scripts/dados/*`, `package.json`).
  2. `e48ffde` — **#142**: bicicleta holandesa com física, estacionamento, campainha e som (`pedal.ts`, `acao.ts`, `bicicleta.ts`, `som-bicicleta.ts`, `acoes-heroi.ts`, `scene.ts`, `main.ts`, `variacoes.glb`).
  3. `65bbd6e` — **#141**: cenas antigas de Freiburg com fala própria, reencontro e glosa.
  4. `32dc872` — **#143**: enredo de Freiburg cap. 1 (`freiburg-moradores.ts`, `moradores.test.ts`, `freiburg.ts`, `rpg.ts`).
  5. `7f7f75d` — **#144**: enredo de Freiburg cap. 2 (`freiburg-cap2.ts`, `relogio.ts`, `capituloAtual`, `RELOGIO_FLAGS`, novos moradores `sommer`, `lenz`, `seidel`, `public/voz/manifest.json`).
  6. `f1a34bd` — **#146**: prédios do cap. 2 (`Uhrmacherwerkstatt Sommer`, `Weinstube am Bächle`, `Stadtarchiv` e peças de interior em `public/modelos/`, `freiburg-mapa.ts`, `freiburg.ts`, `marcos.test.ts`, `proporcao.test.ts`, `CREDITOS.md`).
- **Estado da missão `#93` (PR #119 — fábrica de descobertas + save v3):** **não estava incluída** na `origin/main` até o fetch final (`f1a34bd`); `git ls-tree --name-only origin/main src/core/descobertas.ts` retornou vazio. Nenhum código da `#93` foi inventado; o save v3 (`SAVE_VERSION = 3`) com `interiors` + `orders` permanece intacto.

## 2. Conflitos resolvidos e ajustes semânticos

| Arquivo | Tipo | Resolução aplicada |
|---|---|---|
| `src/core/game.ts` | Conflito direto (`7f7f75d`) | Preservados `temFlag`/`relogio(clock(s))` em `has()`, `capituloAtual(s, n)` (em `choose`, `exploreStep`, `objectivePos`, `hint`) e a guarda `indo(n.at)` em `exploreStep`, combinados ao isolamento total de `s.interior` (`choose` restringe `city.npcs` a `!s.interior` e marca `inpc.interaction.doneFlag` dentro do interior). |
| `src/core/interiores.ts` | Ajuste semântico (`#144`) | `matchesFlag` passou a avaliar flags virtuais de `relogio.ts` quando `clockBase` está presente no estado (retrocompatível com `{ flags }`), e `nearestStreetTriggerId` (usado em `exitInterior` para `closedNear`) passou a considerar `npc.capitulos`, evitando disparo acidental de capítulo 2 ao sair na rua. |
| `src/core/validar-conteudo.ts` | Auto-merge conferido (`7f7f75d`) | Mantidos juntos `RELOGIO_FLAGS` + validação/coleta de `npc.capitulos` da `main` e `validateInteriorDef` + `interior-order-link` via `options.orders` da `mission/94`. |
| `src/ui/acoes-heroi.ts` | Conflito direto (`#142`) | Preservada integralmente a bicicleta holandesa na praça (`alternarBicicleta`, `ac.pedal`, `ac.estacionada`, `bSino`, `campainha`, `somBicicleta`, `pilotando`, `passoPedal`/`rumoAte`). Em interiores: `pode(g)` bloqueia ações da praça; `pilotando()` retorna `false`; `passo(g, dt)` retorna imediatamente; `quadro()` mantém `ritmo = 1`, `dataset.bicicleta = 'false'`, `bSino.hidden = true` e `somBicicleta(null, 0)`; transição rua → interior cancela ação/corrida/pedal, limpa `alvo`/`ultimoFreio`, silencia som, oculta `caixa`/`bSino`/`menu`, preserva `ac.estiloAndar` e preserva `ac.estacionada` (ou estaciona em `returnAt` se entrou pedalando), zerando `estacionada` apenas ao trocar de `Game`. |
| `src/render/scene.ts` | Conflito direto (`#142`) | Preservados pose/física/inclinação/em pé/estacionamento da bicicleta (`bike.atualizar(pd)`, `empe`, `bike.estacionar(true)`), mantendo `bike.grupo` sob `streetRoot` (`name = 'bicicleta-heroi'`), criação lazy apenas quando `!entry && (ac.bicicleta || ac.estacionada)`, `bike.grupo.visible = !entry && ((ac.bicicleta && avatar.root.visible) || !!ac.estacionada)` e `avatar.root.rotation.set(0, player.rotation.y, 0)` dentro de interiores. Novos moradores `sommer`, `lenz` e `seidel` residem em `streetRoot` e ficam pausados/ocultos nos interiores. |
| `src/main.ts` | Auto-merge + ajuste semântico (`#142`) | Preservado `if ((dx || dz) && !acoesH.pilotando()) nudge(...)`; atalhos `E`/`Espaço` respeitam `e.repeat`, interior vs rua e `acoesH.pilotando()` (pedalando na rua sem barco capturável, `Espaço` aciona apenas a campainha sem pular nem disparar portal/encomenda). |
| `src/content/freiburg-mapa.ts` | Auto-merge conferido (`#146`) | Preservadas integralmente as novas construções do PR `#146` (`Weinstube am Bächle`, `Stadtarchiv`, `Uhrmacherwerkstatt Sommer` + casa azul leste `{ x: 52.5, z: -1.5 }`), mantendo `interiors: freiburgInteriors`. |
| `src/content/interiores.ts` | Ajuste semântico (`#146`) | Como o PR `#146` dividiu o prédio leste `{ x: 52.5, z: -6, d: 18 }` em `Uhrmacherwerkstatt Sommer` (`z = -10.5`) e casa do casario (`z = -1.5`), o portal do `antiquario-weber` foi centralizado na casa do casario (`portal.at = { x: 47.2, z: -1.5 }`, `returnAt = { x: 46.6, z: -1.5 }`, a `9,0 m` da Frau Sommer e `12,07 m` da encomenda `weber-alsacia`). |
| `src/ui/acoes-heroi.test.ts`, `src/render/scene-interiores.test.ts`, `src/core/interiores.test.ts` | Testes de coexistência | Ampliados para cobrir física/campainha/som/estacionamento da bicicleta em rua ↔ interior, não-instanciação de bike em interiores, `sommer`/`lenz`/`seidel` sob `streetRoot`, relógio + capítulos do cap. 2 + `closedNear` de capítulo 2 na saída e alinhamento do `antiquario-weber` após `#146`. |

## 3. Prova de paridade com `origin/main` (`f1a34bd`)

- `git merge-base --is-ancestor origin/main HEAD` → **exit `0`**
- `git diff origin/main -- src/content/freiburg.ts src/content/freiburg-moradores.ts src/content/freiburg-cap2.ts src/content/elenco.ts src/content/rpg.ts src/core/lexico.ts src/core/pedal.ts src/core/relogio.ts src/core/acao.ts src/render/bicicleta.ts src/ui/som-bicicleta.ts public/voz/manifest.json public/modelos/CREDITOS.md scripts/lexico.mjs scripts/dados/` → **vazio (exit `0`)**
- `git diff origin/main -- public/modelos/ public/voz/` → **vazio (exit `0`)**
- Fronteira `src/core/`: **0** usos de DOM ou `three.js`.

## 4. Saída resumida dos gates

| Gate | Comando | Resultado |
|---|---|---|
| Ancestralidade | `git merge-base --is-ancestor origin/main HEAD` | **PASS** (exit `0`, ancestral `f1a34bd`) |
| TypeScript | `tsc -p .` (via `npm run check`) | **PASS** (0 erros) |
| Testes | `vitest run` (via `npm run check`) | **PASS** — **43 arquivos · 452 testes aprovados · 0 falhas** (`interiores.test.ts` 18/18, `interior.test.ts` 17/17, `render/interior.test.ts` 17/17, `scene-interiores.test.ts` 2/2, `acoes-heroi.test.ts` 2/2, `moradores.test.ts` 7/7, `lexico.test.ts` 7/7, `pedal.test.ts` 6/6, `bicicleta.test.ts` 3/3, `acao.test.ts` 5/5, `consequencias.test.ts` 4/4, `elenco.test.ts` 17/17, `marcos.test.ts` 3/3, `proporcao.test.ts` 3/3) |
| Peso de contexto | `node scripts/peso.mjs` | **PASS** (`6127 B ≈ 1751 tokens`) |
| Validação de entrega | `node scripts/validar-entrega.mjs` | **PASS** (2 cidades, 1 quest, 5 desafios, 2 encomendas, 0 APIs pagas em 112 arquivos de `src/`, 47 links relativos) |
| Calibração 3D | `node scripts/escala.mjs` | **PASS** (todas as métricas 30 Hz em `1280×720` e `390×844` dentro dos limites) |
| Build | `npm run build` | **PASS** (`vite build` 77 módulos em 517 ms + `dist/escala.json`) |
| Auditoria pedagógica | `npm run turista` | **PASS** (`45 execuções · 39 ok · 6 observacao-editorial · 0 regressao`) |
| Régua lexical | `npm run lexico` | **PASS** (`Nós novos: dentro da régua.`) |

## 5. Handoff pronto para o vault (`handoffs/2026-12-06-gemini-reconciliacao-mission94.md`, ≤ 1 KB)

```markdown
Estado: #94 r3t1 (#145) reconciliada com origin/main f1a34bd (PRs #140–#144 e #146); #93 ainda não entrou na main.
Mudou: merges reais (--no-ff), reconciliação de relógio/capítulos/bicicleta/estacionamento/atalhos, realinhamento do portal Weber após #146 e testes de coexistência.
Verificado: check 43/43 (452 testes), build 0, turista 45/0 regressões, lexico ok, paridade 100% nos arquivos exclusivos da main e merge-base exit 0.
Próximo: conferir preview https://idiomas.mnrs.com.br/jogo-preview/mission-94/ (bicicleta+interiores, moradores caps. 1–2, fachada leste com Sommer/Weber) e publicar PR #117.
Pendências: julgamento visual/ergonomia/FPS no aparelho; registrar este handoff no vault (container sem escrita no GitHub); reconciliar #93 só se entrar na main antes do merge final.
```
