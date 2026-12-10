# Evidências de verificação — Issue #1005 (`r2t4`)

Data: 2026-12-09 · Branch: `agente/1005-montar-motor-2d-em-canvas-controles-mobi` · Base da missão: `mission/976` (`9860bd5a`)

## 1. Testes unitários sem navegador e auditoria de isolamento

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | Passou (`tsc -p .`, 0 erros) |
| `npm run test -- src/cliente2d/motor-2d.test.ts src/cliente2d/bundle.test.ts` | Passou: `motor-2d.test.ts` (10/10, 195 ms, 0 `console.error`/0 `console.warn`) e `bundle.test.ts` (4/4, 29 ms, incluindo auditoria de `dist/2d/index.html`) |
| `npm run check && npm run build` | Passou 100% verde (código 0): 317/317 arquivos de teste (5613 passed, 1 expected fail, 1 skipped), `=== VALIDAÇÃO DE ENTREGA: PASS ===`, build web em 1,64 s e build servidor em 463 ms |

## 2. Auditoria de zonas

- `npm run zonas -- --base origin/mission/976 --zona cliente2d`: **código 0** (`dentro da zona cliente2d (7 arquivos)` + `docs/evidencias/issue-1005/verificacao.md` em `livre`).
- `npm run zonas -- --checar`: **código 0** (`cliente2d`: 8 arquivos, 0 sobreposições entre zonas).
- Observação sobre `--base origin/main`: a branch de integração `mission/976` herda o commit `9860bd5a` (PR #1004 / `r2t1`), que registrou a zona `cliente2d` em `zonas.json`, `vite.config.ts` e `src/core/zonas.test.ts`. Esta parte `r2t4` não alterou nenhum arquivo em `motor`, `comum` ou `cidade:*`.

## 3. Auditoria de bundle pós-build (`/jogo/2d/`)

Nenhum arquivo de `src/cliente2d/` ou `dist/2d/` importa ou referencia `three` nem `src/render/`.

| Asset transitivo de `dist/2d/index.html` | Tamanho bruto | Gzip |
| --- | ---: | ---: |
| `2d/index.html` | 13.814 B | 3.392 B |
| `assets/cliente2d-QEiPEOe1.js` | 59.284 B | 20.611 B |
| `assets/modulepreload-polyfill-P2Xu9kJm.js` | 670 B | 389 B |
| `assets/tarefa-DbNjbYcQ.js` | 63.130 B | 22.446 B |
| `assets/turno-CqFIzW-I.js` | 118.557 B | 39.950 B |
| **Total transitivo 2D** | **255.455 B (~249 KiB)** | **86.788 B (~84,8 KiB)** |
| Referências ao chunk `three-*.js` (794.934 B) | **0** | **0** |

## 4. Cobertura dos testes sem navegador (`src/cliente2d/motor-2d.test.ts`)

1. Movimento em grade (4 direções) e bloqueio por colisão com paredes, balcão, bancos, NPCs, mala verde e água do Liffey (com travessia pela Ha'penny Bridge).
2. Toque-para-andar com BFS passo-a-passo até tile caminhável, até Ciarán através do balcão, até Aoife através do balcão, até a mala verde e até portais (sem cruzar portais intermediários por acidente).
3. Transições nos dois sentidos entre `interior-connolly` ↔ `exterior` ↔ `interior-lantern` com fade rápido (`DURACAO_FADE_PORTAL_MS`) e atualização imediata do local no HUD.
4. Renderização em Canvas 2D com `imageSmoothingEnabled = false`, escala inteira (`4×` em 390×844 @ DPR 2; `5×` em 1280×720 @ DPR 1), câmera limitada às bordas do mapa, projeção tela→tile, bolha de interação sobre NPC/mala e pausa automática em `visibilitychange`.
5. Controles de teclado (Setas/WASD, Enter/Espaço, Esc, `C` ignorado dentro de `<input>`), D-pad virtual + botão `A` ocultados automaticamente quando diálogo ou Caderno abrem, e deslocamento do diálogo via `visualViewport` (`--kb-offset-2d`).
6. Fluxo completo da cena da mala: conversa GBA com retrato 16×16, alternância de tradução PT, nota gramatical/correção (`I find` → `I found`), inspeção da mala verde, devolução ao Eoin e registro com Ciarán, continuidade da conversa livre após a mala resolvida, tela do Caderno com vocabulário/dicas/erros, troca de nível `A1`/`A2`/`B1`, persistência e `Reiniciar cena`.
7. Transporte online (`/jogo/api/conta` + `/jogo/api/conversa/turno`) com modo `Online`, soma de `custoUsd` e renderização de `ensino` devolvido pelo servidor, além de fallback limpo para o motor local.
