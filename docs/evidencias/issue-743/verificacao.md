# Evidências — Issue #743 (t1 da missão #737)

Data: 2026-12-08
Branch: `agente/743-impedir-aberturas-automaticas-de-missoes`

## Verificações executadas (sem navegador)

### 1. Testes focados nas mudanças
Comando:
```bash
npx vitest run src/ui/missao.test.ts src/core/conversa/ficha-derivada.test.ts src/ui/hud.test.ts
```
Resultado:
- `src/ui/hud.test.ts`: 32 passed
- `src/ui/missao.test.ts`: 20 passed
- `src/core/conversa/ficha-derivada.test.ts`: 21 passed
- Total: 3 arquivos, 73 testes aprovados.

### 2. Verificação completa e build de produção
Comando:
```bash
npm run check && npm run build
```
Resultado:
- `tsc -p .`: sem erros de tipo.
- `vitest run`: **246 arquivos aprovados (246)** · **3898 testes aprovados**, 1 skipped, 0 falhas.
- `scripts/peso.mjs`: `peso fixo por sessão: 7253 B ≈ 2072 tokens`.
- `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs` (A1 e A2), `scripts/validar-entrega.mjs`, `scripts/escala.mjs`: todos verdes.
- `vite build` (cliente): `✓ built in 1.77s`.
- `vite build -c server/vite.config.ts` (servidor): `✓ built in 384ms`.

## Números verificados nos critérios de aceite
- **Abertura automática ao entrar na cidade:** removida a chamada `if (!bot) showForecast()` em `src/main.ts`; `#missao` permanece `hidden = true` ao iniciar a cidade.
- **Abertura automática pós-desafio:** `src/ui/hud.ts` substituiu `ped.onShowEvidence(newlyDone[0])` por `ped.onMissionNotice?.(id)` (sinal não bloqueante); `onShowEvidence` nunca é disparado automaticamente.
- **Quadro de missões inicial:** `CITY_BOARD_PAGE_SIZE = 6` em `src/ui/missao.ts` (Freiburg: 6 de 19 na visão inicial com `Mostrar mais (+6)` e `Ver todas (19)`; Strasbourg: 6 moradores + 1 ponto de exploração = 7 opções na visão inicial com `Mostrar mais (+5)`). Prioridade: foco ativo → em andamento → destacadas → disponíveis → concluídas.
- **Selo de novidade:** `.missao-badge` presente em `#missaoHud` (HUD compacto no topo) e `#missaoBtn` (rodapé do caderno), limpo automaticamente ao abrir o quadro, cartão de previsão ou evidência.
- **Conversa livre por convite:** `conversaLivreAutoral` e `moradorParaConversaLivre` em `src/core/conversa/gatilho.ts` aplicam a mesma proteção de `conversaLivreDerivada` (`destino && !indo` não interrompe; `modoConvite = true` emite `g.state.convite = { quem, node: '', flags: [], livre: true }` sem abrir sozinho; compatibilidade preservada quando `!modoConvite`).
