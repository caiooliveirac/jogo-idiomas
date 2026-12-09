# Issue #924 — Evidências de verificação (UI das 5 fases, Caderno, save, servidor e gate no check)

Data: 2026-12-09 · Branch base: `mission/844` (`9f8dbd2e`) · Parte `t4` da missão #844.

## 1. Testes focados da entrega

Comando:

```bash
npx vitest run src/ui/conversa-tarefa.test.ts src/ui/conversa-ux-regua.test.ts src/ui/conversa-livre.test.ts server/app.test.ts server/save-conta.test.ts
```

Resultado: **5 arquivos, 46 testes, todos verdes** (`src/ui/conversa-tarefa.test.ts`: 6 testes; `src/ui/conversa-livre.test.ts`: 25 testes; `src/ui/conversa-ux-regua.test.ts`: 8 testes; `server/app.test.ts`: 5 testes; `server/save-conta.test.ts`: 2 testes).

Cobertura validada em `src/ui/conversa-tarefa.test.ts` (sem navegador, zero erros/avisos de console):

| Cenário | Resultado |
|---|---|
| Fase 1 (Gancho com Bastien) → aceitar e iniciar tarefa | PASS (`fase: 'mentor'`) |
| Fase 2 (Mentor Lucie): 9 expressões (6–10), abas `Completa` / `Curta` / `Mínima · apontar + palavra`, áudio condicional com degradação limpa, ensaio | PASS (`ensaiou: true`, `fase: 'fazer'`) |
| Fase 3 (Fazer com Madame Roux, modo local) — Rota `completa` (sozinho) | PASS (`+110` centavos, `bredele-roux`, `recuperacao-plena`, `demonstrado: 1`) |
| Fase 3 (Fazer com Madame Roux, modo local) — Rota `curta` (com ajuda) | PASS (`+110` centavos, sem `bredele-roux`, `reconhecimento-assistido`, `demonstrado: 0`) |
| Fase 3 (Fazer com Madame Roux, modo local) — Rota `minima` (`👆 Apontar` + palavra + aceitar troco) | PASS (`+60` centavos, sem `bredele-roux`, `assists` inclui `seta`, comentário posterior no Bastien) |
| Fase 4 (Fechamento): "Você disse / Um nativo diria / Também dá para dizer" + usadas e faltantes em `vocab.ts` + aba Caderno | PASS (usadas com `recuperou` na rota autônoma; faltantes com `saved: true`, `intervaloDias: 0`, na fila `dueWords`) |
| Fase 5 (Reencontro) em modo local e via API (`server/app.ts`) | PASS (`PedidoTurno.tarefa` sanitizado e repassado ao `processarTurno` / modelo; expira após 3 missões) |
| Save/reload retrocompatível (`game.ts`, `pedagogia.ts`, `pedagogia-bridge.ts`, `save-sinc.ts`) e idempotência | PASS |
| Acesso via URL (`?cidade=strasbourg&nivel=A1&tarefa=...`) e quadro da praça (`#missao`) | PASS |
| Validador negativo (`validarInstanciaTarefa`): sem 3 rotas, sem reencontro, fora da lista-alvo, NPC/item/currículo inválido | PASS (todos rejeitados com erro explícito) |

## 2. Validação completa e build (`npm run check && npm run build`)

Comando:

```bash
npm run check && npm run build
```

Resultados observados (saída 0):

- `tsc -p .`: **0 erros**
- `vitest run`: **294 arquivos passaram (294)** · **5030 testes passaram | 1 expected fail | 1 skipped (5032)** · 831,41 s
- `scripts/peso.mjs`: **PASS** (peso fixo por sessão: 7253 B)
- `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs de --checar`, `scripts/lista-alvo.mjs de --nivel A2 --checar`: **PASS**
- `scripts/validar-entrega.mjs`: **`Tarefas comunicativas validadas: 1 (1 cidade(s))`** · **`=== VALIDAÇÃO DE ENTREGA: PASS ===`** · 0 referências a APIs pagas em `src/`
- `scripts/escala.mjs`: **PASS**
- `vite build`: **✓ built in 1.39s**
- `vite build -c server/vite.config.ts`: **✓ built in 491ms**

## 3. O que conferir no preview (julgamento humano)

- Abrir `?cidade=strasbourg&nivel=A1&tarefa=strasbourg-padaria-troco-a1` (ou `?cidade=strasbourg&nivel=A1&conversa=bastien`, ou pela praça no botão **Missões (J)** → **Tarefas comunicativas**):
  1. Cartão da Fase 1 (Gancho) com Bastien e transição ao aceitar.
  2. Cartão da Fase 2 (Mentor) com Lucie: legibilidade das 3 abas (`Completa`, `Curta`, `Mínima · apontar + palavra`), lista das expressões e bloco de ensaio no desktop e no celular.
  3. Cartão da Fase 3 (Fazer de verdade) com Madame Roux: lembrete do objetivo, botão `👆 Apontar`, etapa do troco (`0,60 €`) e conclusão nas 3 rotas sem travar.
  4. Cartão da Fase 4 (Fechamento) com "Você disse / Um nativo diria / Também dá para dizer" e visualização imediata na aba 📒 Caderno.
  5. Fase 5 (Reencontro) ao falar com Lucie, Colette ou Étienne depois de concluir a tarefa.
