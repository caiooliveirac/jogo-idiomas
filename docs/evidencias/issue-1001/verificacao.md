# Evidências da verificação — Issue #1001 (r2t3 · Cliente 2D: sessão, conversa, mala e Caderno)

Data: 2026-12-09
Branch: `agente/1001-conectar-cliente-2d-ao-motor-de-conversa`

## Arquivos criados (zona `cliente2d` + `livre`)
- `src/cliente2d/sessao.ts` (696 linhas)
- `src/cliente2d/conversa.ts` (1021 linhas)
- `src/cliente2d/caderno.ts` (398 linhas)
- `src/cliente2d/conversa-2d.test.ts` (576 linhas)
- `docs/evidencias/issue-1001/verificacao.md` (este relatório)

Nenhum arquivo em `src/core/`, `src/content/`, `src/render/`, `src/ui/`, `server/`, `zonas.json`, `mapa.ts` ou `sprites.ts` foi modificado.

## Testes direcionados
Comando: `npm run test -- src/cliente2d/conversa-2d.test.ts`
Resultado:
- `Test Files  1 passed (1)`
- `Tests  9 passed (9)` (329 ms)

Cenários cobertos sem rede real e sem navegador:
1. Inicialização de `Game` real de Dublin (`A1` padrão), troca de nível (`A1` → `A2` → `B1`), persistência em `localStorage` isolado (`jogo-idiomas-2d-dublin-v1`) e reinício completo da cena.
2. Inspeção direta do objeto `mala-verde` na plataforma 2 (`E. D. · Belfast 10:15 · recibo Moore Street`), registro no diário e vocabulário inicial em `game.state.vocab` (idempotente).
3. Chamada HTTP injetável para `POST /jogo/api/conversa/turno` (com bootstrap automático `401` → `POST /jogo/api/conta`) e compatibilidade com endpoint customizado `/jogo/api/conversa`, aplicando `ensino`, `reformulacao`, `correcao`, evidências, erros e soma de `custoUsd`.
4. Fallback automático para motor local (`processarTurno` + `local.ts`) em erro de rede, HTTP 503 e timeout, preservando notas didáticas e avanço da cena.
5. Rota A completa (Ciarán → Maeve confirma `pista:mala-dono` → devolução ao Eoin com `mala:devolvida` + `mala:resolvida` + `dublin-eoin-thanks-note`) + continuação pós-mala com Ciarán e Eoin sem resetar flags + recarga completa do storage.
6. Rota B completa no modo local (Ciarán → `ciaran_achados` → `mala:achados` + `mala:resolvida` + `dublin-lost-found-receipt`) + continuação pós-mala com Eoin e Ciarán.
7. Anti-travamento: troca da Rota A para Achados e Perdidos com Ciarán (`ciaran_busca` → `ciaran_achados`) e entrega direta ao Eoin com a descrição da mala verde.
8. Idempotência por `turnoId` e integração com outros moradores de Dublin (Aoife validando venda de chá `dublin-tea` no mesmo motor).
9. Auditoria estática: zero import de `three` ou `src/render/` e zero referência a APIs pagas (`findPaidApiReferences`).

## Verificação completa (`npm run check && npm run build`)
- `tsc -p .`: 0 erros
- `vitest run`: `316 passed (316)` · `5607 passed | 1 expected fail | 1 skipped (5609)`
- `node scripts/validar-entrega.mjs`: `=== VALIDAÇÃO DE ENTREGA: PASS ===`
- `vite build`: `✓ built in 1.49s`
- `vite build -c server/vite.config.ts`: `✓ built in 524ms`

## Verificação de zonas
- `git diff --name-only origin/main...HEAD` contém exclusivamente `src/cliente2d/{sessao,conversa,caderno,conversa-2d.test}.ts` e `docs/evidencias/issue-1001/verificacao.md`.
- Observação de branch paralela: `r2t1` (#999, que registra a zona `cliente2d` em `zonas.json`) roda em paralelo nesta mesma missão (`mission/976`). No estado atual desta branch antes do merge de `r2t1`, `npm run zonas -- --base origin/main --zona cliente2d` retorna saída `2` (`zona desconhecida: cliente2d`). Quando simulado com `cliente2d: ["src/cliente2d/**"]`, todos os arquivos ficam 100% dentro de `cliente2d` + `livre` (0 arquivos fora).
