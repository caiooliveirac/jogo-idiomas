# Verificação — #1125 (cor3 da missão #1069)

**SHA verificado (código final):** `31f9244b292e30a754f1fc8e0bad3983af528246`
Rodado de 2026-12-18T17:55:37Z a 18:02:19Z (UTC), árvore limpa, uma vez só, nesse SHA.
O commit que traz esta pasta só adiciona `docs/evidencias/issue-1125/`: confira com
`git diff --stat 31f9244b..HEAD` (nenhum arquivo fora desta pasta).

| Comando | Saída | Log |
|---|---|---|
| `npm run check` (vozes, assets, tsc, vitest, peso, curriculo --checar, lista-alvo A1/A2, validar-entrega, escala) | **exit 0** · vitest: 342 arquivos; 5994 passaram, 1 falha esperada, 4 pulados (5999), 365,6 s · peso OK · "matriz do currículo em dia" · lista-alvo A1/A2 "em dia" · validar-entrega OK · escala OK | `check.log` |
| `npm run lexico` | **exit 0** · "Nós novos: dentro da régua." | `lexico.log` |
| `npm run build` | **exit 0** · "built in 2.48s" | `build.log` |

## Requisito → evidência → estado

| Requisito / achado da revisão | Evidência no código e nos testes | Estado |
|---|---|---|
| REQ-6: `check` + `lexico` verdes no SHA final, registrados | Tabela acima, logs desta pasta, SHA exato | atendido |
| `src/core/cloze.ts` sem chamador em cena/UI | `situacaoDeLacuna` (`src/core/conversa/fontes.ts`) usa `criarClozeDeVocab`; `avaliarPratica` corrige com `avaliarCloze`; `src/ui/progresso.ts` › `situacoes()` põe a lacuna primeiro para palavra vencida (`v:<chave>`) da Revisão. Testes: `src/core/conversa/lacuna-pratica.test.ts` (5), `src/ui/progresso-lacuna.test.ts` (3: fluxo Revisão → lacuna → acerto conta para `v:<chave>`; "Brotchen" não passa e o retorno não entrega a palavra; sem frase real, sem lacuna) | atendido |
| `confiancaFala` não propagada na conversa livre | `src/ui/conversa-livre.ts` (microfone do navegador e retomada) → `aoResultado(..., { confiancaFala })` → `src/main.ts` → `aplicarEvidencias(..., { confiancaFala })` em `src/core/conversa/ponte.ts` (só evidência de fala autônoma; saneada). Testes: `src/core/confianca-fala.test.ts`, `src/ui/conversa-livre.test.ts` › "conversa livre › confiança do 🎤 chega ao jogo…" | atendido |
| Sem aviso honesto de pronúncia em baixa confiança | `avisoConfiancaFala` / `CONFIANCA_FALA_BAIXA = 0.6` (`src/core/pedagogia.ts`; 0 = não informado); diálogo: `GameState.avisoFala` (transitório) → `.aviso-fala` em `src/ui/hud.ts`; conversa livre: `.cl-aviso-fala`. Testes: `src/core/confianca-fala.test.ts`, `src/ui/feedback-livre-hud.test.ts`, `src/ui/conversa-livre.test.ts` | atendido |
| Crédito não muda com a confiança | `src/core/confianca-fala.test.ts`: `scoreEvidence` e perfil iguais com e sem `confiancaFala` | atendido |

## Commits do ramo (sobre `fdb3f7fe`)

- `f10e2271` Confiança do microfone na conversa livre e aviso honesto de fala hesitante
- `3b608ec6` Cloze em runtime: palavra vencida volta como lacuna na revisão do Caderno
- `31f9244b` Auditoria pedagógica: L2 e L5 refletem cloze na revisão e confiança na conversa livre
