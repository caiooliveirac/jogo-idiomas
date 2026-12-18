# Issue 1122 — cor2 da missão 1069: verificação

Branch `agente/1122-ajustes-pedidos-pela-revisao-rodada-2-de`, base `bc8ec886` (rodada 1).
Todos os caminhos abaixo são exatos a partir da raiz do repositório.

## Comandos e resultado

| Comando | Resultado | Log |
|---|---|---|
| `npm run lexico` | exit 0, "Nós novos: dentro da régua." | `docs/evidencias/issue-1122/lexico.log` |
| `npm run check` (tsc, vitest, peso, currículo, lista-alvo, validar-entrega, escala) | exit 0; vitest: 339 arquivos, 5977 testes passaram, 1 falha esperada, 4 pulados; tsc, peso, currículo, lista-alvo, validar-entrega e escala OK | `docs/evidencias/issue-1122/check.log` |
| `npm run build` | exit 0 (cliente e `dist-server/conversa.mjs`) | `docs/evidencias/issue-1122/build.log` |

## Matriz requisito → evidência

| Requisito | Runtime | Teste | Estado |
|---|---|---|---|
| Resposta livre não reconhecida no diálogo diz o que desviou (artigo, ordem, acento, ortografia, léxico) em vez de só `wie_bitte` | `src/core/game.ts` › `sayFree` / `feedbackDaTentativa` (grava `state.feedbackLivre`, tipo do desvio em `Evidence.detalhe`); `src/core/feedback-corretivo.ts` › `diagnosticarRespostaLivre` | `src/core/feedback-livre.test.ts` | ligado |
| Recast só na 2ª tentativa e só a partir de resposta visível (variante autoral não vaza) | `src/core/game.ts` › `feedbackDaTentativa` | `src/core/feedback-livre.test.ts` ("Den Waldhonik, bite.") | ligado |
| Forma aceita pelo casamento aproximado com desvio ganha "Entendi." + modelo, sem crédito novo | `src/core/game.ts` › `recastDaAceita`; `src/core/casamento.ts` › `matchChoice` (inalterado) | `src/core/feedback-livre.test.ts` (it.each: artigo, sem artigo, ordem, trema a mais) | ligado |
| Pista "sobrou um acento/trema" quando o jogador põe marca a mais | `src/core/feedback-corretivo.ts` › `promptAcento` | `src/core/feedback-corretivo.test.ts` (`Käffee`, `noïr`) | ligado |
| HUD mostra a pista e o modelo (escapados), a ponte PT tem prioridade | `src/ui/hud.ts` › `renderDialogHtml` (`.feedback-corretivo`, `role="status"`) | `src/ui/feedback-livre-hud.test.ts` | ligado |
| `confidence` do microfone chega à `Evidence` de fala, saneada em [0, 1], sem mudar crédito; escrita nunca recebe | `src/ui/hud.ts` (onresult do microfone) → `src/core/game.ts` › `sayFree` / `choose` / `escolher` (`confiancaDaFala`) → `src/core/pedagogia.ts` › `sanitizarConfiancaFala` | `src/core/feedback-livre.test.ts` (1.7→1, 0.42, NaN omitido, escrita, ponte 0.3) | ligado no diálogo |
| Entrada de voz genérica entrega a confiança a quem quiser usar | `src/ui/voz-entrada.ts` › `criarEntradaVoz` (3º argumento de `aoTexto`) | `src/ui/voz-entrada.test.ts` (0.62 chega; NaN não chega) | ligado |
| Docs sem nome curto ambíguo e alinhados ao runtime | `docs/auditoria-pedagogia.md`, `docs/pedagogia.md`, `docs/vault-patch.md`, `docs/constituicao.md` (`src/core/vocab.ts` ≠ `src/ui/vocab.ts`) | `node scripts/peso.mjs` dentro de `npm run check` | corrigido |
| Anti-cramming, intercalação, retenção estimada (rodadas anteriores, sem regressão) | `src/core/vocab.ts` › `review` / `dueWords` / `retencaoEstimada` | `src/core/vocab.test.ts` | sem regressão |
| Cloze: motor puro (rodadas anteriores, sem regressão) | `src/core/cloze.ts` › `avaliarCloze` | `src/core/cloze.test.ts` | motor pronto; sem UI (pendência) |

## Fora desta rodada (pendências reais)

- Confiança da fala na conversa livre: `src/ui/conversa-livre.ts` → `src/core/conversa/ponte.ts` ainda não repassa `confiancaFala`.
- Aviso honesto de pronúncia na UI (confiança baixa → "o microfone entendeu, mas confira a pronúncia").
- `src/core/cloze.ts` ainda não é chamado por cena nem por UI.
